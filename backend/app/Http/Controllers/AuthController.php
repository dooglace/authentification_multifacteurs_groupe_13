<?php

namespace App\Http\Controllers;

use App\Models\LoginHistory;
use App\Models\OtpCode;
use App\Models\User;
use App\Services\OtpException;
use App\Services\OtpService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;

class AuthController extends Controller
{
    /** Hash factice : le temps de réponse est le même que l'e-mail existe ou non. */
    private const DUMMY_HASH = '$2y$12$Vz.yhlLb65iV3tZUkmFD/OexTKXtMDsmiaYgLlGlweo0Vyxwt1G/u';

    public function __construct(private readonly OtpService $otp)
    {
    }

    /* ------------------------------------------------------------------ */
    /*  Inscription                                                        */
    /* ------------------------------------------------------------------ */
    public function register(Request $request): JsonResponse
    {
        $request->merge([
            'email'    => mb_strtolower(trim((string) $request->input('email'))),
            'whatsapp' => preg_replace('/[\s().\-]/', '', (string) $request->input('whatsapp')),
        ]);

        $data = $request->validate([
            'nom'      => ['required', 'string', 'min:2', 'max:100'],
            'prenom'   => ['required', 'string', 'min:2', 'max:100'],
            'whatsapp' => ['required', 'regex:/^\+[1-9]\d{7,14}$/', 'unique:users,whatsapp'],
            'email'    => ['required', 'email', 'max:190', 'unique:users,email'],
            'password' => ['required', 'string', 'confirmed', Password::min(8)->letters()->numbers()],
        ]);

        User::create([
            'nom'      => trim($data['nom']),
            'prenom'   => trim($data['prenom']),
            'whatsapp' => $data['whatsapp'],
            'email'    => $data['email'],
            'password' => $data['password'], // haché automatiquement (cast "hashed")
        ]);

        return response()->json(['message' => 'Compte créé. Vous pouvez maintenant vous connecter.'], 201);
    }

    /* ------------------------------------------------------------------ */
    /*  Connexion : étape 1 (mot de passe)                                 */
    /* ------------------------------------------------------------------ */
    public function login(Request $request): JsonResponse
    {
        // "identifier" = e-mail OU numéro WhatsApp ("email" reste accepté par compatibilité).
        $request->merge(['identifier' => $request->input('identifier', $request->input('email'))]);
        $data = $request->validate([
            'identifier' => ['required', 'string', 'max:190'],
            'password'   => ['required', 'string'],
        ]);

        $user = $this->findByIdentifier($data['identifier']);

        if ($user && $user->isLocked()) {
            $minutes = max(1, (int) ceil(($user->locked_until->timestamp - now()->timestamp) / 60));
            return response()->json([
                'message' => "Trop d'échecs. Compte bloqué temporairement, réessayez dans {$minutes} min.",
                'reason'  => 'locked',
            ], 429);
        }

        $valid = Hash::check($data['password'], $user?->password ?? self::DUMMY_HASH);

        if (! $user || ! $valid) {
            if ($user) {
                LoginHistory::record($user, $request, LoginHistory::PASSWORD_FAILED);
                $failures = $user->failed_attempts + 1;
                if ($failures >= (int) config('nfactors.lockout.max_failures')) {
                    $user->forceFill([
                        'failed_attempts' => 0,
                        'locked_until'    => now()->addMinutes((int) config('nfactors.lockout.minutes')),
                    ])->save();
                } else {
                    $user->forceFill(['failed_attempts' => $failures])->save();
                }
            }
            return response()->json(['message' => 'E-mail ou mot de passe incorrect.', 'reason' => 'bad_credentials'], 422);
        }

        $user->forceFill(['failed_attempts' => 0, 'locked_until' => null])->save();

        try {
            [$otp, $channels] = $this->otp->issue($user, OtpCode::LOGIN);
        } catch (OtpException $e) {
            return $this->otpError($e);
        }

        return response()->json([
            'message'     => 'Un code de vérification vous a été envoyé.',
            'challenge'   => $otp->challenge,
            'destination' => ['email' => $user->maskedEmail(), 'whatsapp' => $user->maskedWhatsapp()],
            'channels'    => $channels,
            'expires_in'  => $this->otp->ttl() * 60,
            'resend_in'   => (int) config('nfactors.otp.resend_seconds'),
        ]);
    }

    /* ------------------------------------------------------------------ */
    /*  Connexion : étape 2 (code OTP)                                     */
    /* ------------------------------------------------------------------ */
    public function verifyOtp(Request $request): JsonResponse
    {
        $data = $request->validate([
            'challenge' => ['required', 'string', 'max:64'],
            'code'      => ['required', 'digits:6'],
        ]);

        try {
            $otp = $this->otp->verify($data['challenge'], $data['code'], OtpCode::LOGIN);
        } catch (OtpException $e) {
            if ($e->otp && in_array($e->reason, ['wrong', 'too_many'], true)) {
                LoginHistory::record($e->otp->user, $request, LoginHistory::OTP_FAILED);
            }
            return $this->otpError($e);
        }

        $user = $otp->user;
        LoginHistory::record($user, $request, LoginHistory::SUCCESS);

        $token = $user->createToken(
            'web',
            ['*'],
            now()->addHours((int) config('nfactors.token_hours'))
        )->plainTextToken;

        return response()->json(['token' => $token, 'user' => $user->toPublic()]);
    }

    public function resendOtp(Request $request): JsonResponse
    {
        $data = $request->validate([
            'challenge' => ['required', 'string', 'max:64'],
            'purpose'   => ['nullable', 'in:login,reset_password'],
        ]);

        try {
            [$otp, $channels] = $this->otp->resend($data['challenge']);
        } catch (OtpException $e) {
            // Mot de passe oublié : même réponse que le compte existe ou non.
            if ($e->reason === 'invalid' && ($data['purpose'] ?? null) === OtpCode::RESET) {
                return response()->json([
                    'message'    => "Si un compte existe, un nouveau code vient d'être envoyé.",
                    'channels'   => null,
                    'expires_in' => $this->otp->ttl() * 60,
                    'resend_in'  => (int) config('nfactors.otp.resend_seconds'),
                ]);
            }
            return $this->otpError($e);
        }

        return response()->json([
            'message'    => 'Un nouveau code vous a été envoyé.',
            'channels'   => $channels,
            'expires_in' => $this->otp->ttl() * 60,
            'resend_in'  => (int) config('nfactors.otp.resend_seconds'),
        ]);
    }

    /* ------------------------------------------------------------------ */
    /*  Mot de passe oublié                                                */
    /* ------------------------------------------------------------------ */
    public function forgotPassword(Request $request): JsonResponse
    {
        // "identifier" = e-mail OU numéro WhatsApp ("email" reste accepté par compatibilité).
        $request->merge(['identifier' => $request->input('identifier', $request->input('email'))]);
        $data = $request->validate(['identifier' => ['required', 'string', 'max:190']]);
        $user = $this->findByIdentifier($data['identifier']);

        $challenge = bin2hex(random_bytes(24)); // factice si le compte n'existe pas
        if ($user) {
            try {
                [$otp] = $this->otp->issue($user, OtpCode::RESET);
                $challenge = $otp->challenge;
            } catch (OtpException $e) {
                return $this->otpError($e);
            }
        }

        // Réponse identique que le compte existe ou non (pas de fuite d'information) :
        // on n'affiche que la version masquée de ce que l'utilisateur a lui-même saisi.
        return response()->json([
            'message'     => "Si un compte correspond, un code de réinitialisation vient d'être envoyé.",
            'challenge'   => $challenge,
            'destination' => ['label' => $this->maskIdentifier($data['identifier'])],
            'expires_in'  => $this->otp->ttl() * 60,
            'resend_in'   => (int) config('nfactors.otp.resend_seconds'),
        ]);
    }

    public function resetPassword(Request $request): JsonResponse
    {
        $data = $request->validate([
            'challenge' => ['required', 'string', 'max:64'],
            'code'      => ['required', 'digits:6'],
            'password'  => ['required', 'string', 'confirmed', Password::min(8)->letters()->numbers()],
        ]);

        try {
            $otp = $this->otp->verify($data['challenge'], $data['code'], OtpCode::RESET);
        } catch (OtpException $e) {
            return $this->otpError($e);
        }

        $user = $otp->user;
        $user->forceFill([
            'password'        => $data['password'],
            'failed_attempts' => 0,
            'locked_until'    => null,
        ])->save();
        $user->tokens()->delete(); // déconnecte les autres appareils
        LoginHistory::record($user, $request, LoginHistory::PASSWORD_RESET);

        return response()->json(['message' => 'Mot de passe modifié. Vous pouvez vous connecter.']);
    }

    /* ------------------------------------------------------------------ */
    /*  Session                                                            */
    /* ------------------------------------------------------------------ */
    public function me(Request $request): JsonResponse
    {
        return response()->json(['user' => $request->user()->toPublic()]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();
        return response()->json(['message' => 'Déconnecté.']);
    }

    /**
     * Retrouve l'utilisateur à partir d'un e-mail ou d'un numéro de téléphone.
     * Numéro accepté avec ou sans "+", avec espaces, ou sans indicatif si un seul compte correspond.
     */
    private function findByIdentifier(string $identifier): ?User
    {
        $identifier = trim($identifier);

        if (str_contains($identifier, '@')) {
            return User::where('email', mb_strtolower($identifier))->first();
        }

        $digits = preg_replace('/\D+/', '', $identifier) ?? '';
        if (strlen($digits) < 8) {
            return null;
        }
        if (str_starts_with($identifier, '00')) {
            $digits = substr($digits, 2);
        }

        // 1) numéro complet avec indicatif : 22997000000 ou +22997000000
        $user = User::where('whatsapp', '+' . $digits)->first();
        if ($user) {
            return $user;
        }

        // 2) numéro local sans indicatif : accepté seulement s'il ne correspond qu'à un compte
        $matches = User::where('whatsapp', 'like', '%' . ltrim($digits, '0'))->limit(2)->get();
        return $matches->count() === 1 ? $matches->first() : null;
    }

    /** jo***@gmail.com  ou  +229 ••••••00 */
    private function maskIdentifier(string $identifier): string
    {
        $identifier = trim($identifier);
        if (str_contains($identifier, '@')) {
            [$local, $domain] = array_pad(explode('@', mb_strtolower($identifier), 2), 2, '');
            return mb_substr($local, 0, 2) . '***@' . $domain;
        }
        $digits = preg_replace('/\D+/', '', $identifier) ?? '';
        return strlen($digits) >= 6
            ? '+' . substr($digits, 0, 3) . ' ••••••' . substr($digits, -2)
            : '••••••';
    }

    private function otpError(OtpException $e): JsonResponse
    {
        return response()->json(['message' => $e->getMessage(), 'reason' => $e->reason], $e->status);
    }
}
