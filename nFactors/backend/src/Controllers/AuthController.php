<?php
declare(strict_types=1);

namespace App\Controllers;

use App\Core\Config;
use App\Core\HttpException;
use App\Core\Request;
use App\Core\Response;
use App\Core\Session;
use App\Models\LoginHistory;
use App\Models\User;
use App\Services\OtpService;
use App\Validation\AuthValidator;

/**
 * Inscription, connexion en 2 étapes (mot de passe puis OTP), mot de passe oublié.
 *
 * Étapes de la session PHP :
 *   - pending_login : mot de passe correct, OTP en attente (PAS encore connecté)
 *   - user_id       : OTP validé, utilisateur réellement connecté
 *   - pending_reset : demande de réinitialisation en cours
 */
final class AuthController
{
    private User $users;
    private LoginHistory $history;
    private OtpService $otp;

    public function __construct()
    {
        $this->users   = new User();
        $this->history = new LoginHistory();
        $this->otp     = new OtpService();
    }

    // POST /api/auth/register
    public function register(): void
    {
        $d = Request::json();
        $errors = AuthValidator::register($d);
        if ($errors) {
            throw new HttpException(422, 'Veuillez corriger les champs indiqués.', $errors);
        }

        $email = strtolower(trim((string) $d['email']));
        if ($this->users->findByEmail($email) !== null) {
            throw new HttpException(422, 'Veuillez corriger les champs indiqués.', ['email' => 'Cette adresse e-mail est déjà utilisée.']);
        }

        // Le numéro WhatsApp sert aussi d'identifiant de connexion : il doit être unique.
        $phone = AuthValidator::normalizePhone((string) $d['whatsapp']);
        if ($this->users->findByWhatsapp($phone) !== null) {
            throw new HttpException(422, 'Veuillez corriger les champs indiqués.', ['whatsapp' => 'Ce numéro WhatsApp est déjà utilisé.']);
        }

        $this->users->create(
            trim((string) $d['nom']),
            trim((string) $d['prenom']),
            $phone,
            $email,
            password_hash((string) $d['password'], PASSWORD_DEFAULT)
        );

        Response::json(['message' => 'Compte créé avec succès. Vous pouvez vous connecter.'], 201);
    }

    // POST /api/auth/login   (étape 1 : e-mail OU numéro WhatsApp + mot de passe)
    public function login(): void
    {
        $d = Request::json();
        $password = (string) ($d['password'] ?? '');
        $raw      = trim((string) ($d['identifier'] ?? $d['email'] ?? ''));
        if ($raw === '' || $password === '') {
            throw new HttpException(422, 'Saisissez votre e-mail ou numéro WhatsApp, et votre mot de passe.');
        }

        $identity = AuthValidator::identify($raw);
        if ($identity === null) {
            throw new HttpException(422, AuthValidator::IDENTIFIER_ERROR);
        }
        // Le code sera envoyé sur le canal correspondant à ce que la personne a saisi.
        $channel = $identity['type'] === 'email' ? OtpService::CHANNEL_EMAIL : OtpService::CHANNEL_WHATSAPP;

        $user = $this->users->findByIdentity($identity);

        if ($user !== null) {
            $failures = $this->history->recentPasswordFailures((int) $user['id'], (int) Config::get('app.lockout_minutes'));
            if ($failures >= (int) Config::get('app.max_login_failures')) {
                throw new HttpException(429, 'Trop de tentatives échouées. Réessayez dans ' . Config::get('app.lockout_minutes') . ' minutes.');
            }
        }

        // Même message que l'e-mail existe ou non : on ne révèle pas quels comptes existent.
        // password_verify est exécuté dans tous les cas pour garder un temps de réponse similaire.
        $hash = $user['password_hash'] ?? '$2y$10$CHWaerS4f2r6SqWF5Avrz.R5dzEoIdenLeICEo5RkwhrMFJBJ/Bni';
        $valid = password_verify($password, $hash) && $user !== null;

        if (!$valid) {
            if ($user !== null) {
                $this->history->record((int) $user['id'], Request::ip(), Request::userAgent(), LoginHistory::PASSWORD_FAILED);
            }
            throw new HttpException(401, 'Identifiant ou mot de passe incorrect.');
        }

        Session::regenerate();
        Session::forget('user_id');
        Session::set('pending_login', ['user_id' => (int) $user['id'], 'channel' => $channel]);

        $delivery = $this->otp->issue($user, OtpService::LOGIN, false, $channel);

        Response::json([
            'otp_required' => true,
            'message'      => 'Un code de vérification vous a été envoyé.',
            'delivery'     => $delivery,
            'channel'      => $channel,
            'email'        => self::maskEmail($user['email']),
            'whatsapp'     => self::maskPhone($user['whatsapp']),
        ]);
    }

    // GET /api/auth/pending   (infos affichées sur la page OTP)
    public function pending(): void
    {
        $user = $this->pendingLoginUser();
        Response::json([
            'email'    => self::maskEmail($user['email']),
            'whatsapp' => self::maskPhone($user['whatsapp']),
            'channel'  => $this->pendingChannel(),
        ]);
    }

    // POST /api/auth/verify-otp   (étape 2 : code reçu)
    public function verifyOtp(): void
    {
        $user = $this->pendingLoginUser();
        $code = trim((string) (Request::json()['code'] ?? ''));
        if (!AuthValidator::code($code)) {
            throw new HttpException(422, 'Le code doit contenir 6 chiffres.');
        }

        $result = $this->otp->verify((int) $user['id'], OtpService::LOGIN, $code);

        switch ($result['status']) {
            case 'ok':
                Session::regenerate();
                Session::forget('pending_login');
                Session::set('user_id', (int) $user['id']);
                $this->history->record((int) $user['id'], Request::ip(), Request::userAgent(), LoginHistory::SUCCESS);
                Response::json(['user' => User::toPublic($user)]);

            case 'invalid':
                $this->history->record((int) $user['id'], Request::ip(), Request::userAgent(), LoginHistory::OTP_FAILED);
                throw new HttpException(401, "Code incorrect. Il vous reste {$result['remaining']} tentative(s).");

            case 'locked':
                $this->history->record((int) $user['id'], Request::ip(), Request::userAgent(), LoginHistory::OTP_FAILED);
                Session::forget('pending_login');
                throw new HttpException(403, 'Trop d\'essais. Reconnectez-vous pour recevoir un nouveau code.');

            default: // expired
                throw new HttpException(401, 'Ce code a expiré. Demandez-en un nouveau.');
        }
    }

    // POST /api/auth/resend-otp
    public function resendOtp(): void
    {
        $user = $this->pendingLoginUser();
        $delivery = $this->otp->issue($user, OtpService::LOGIN, true, $this->pendingChannel());
        Response::json(['message' => 'Un nouveau code vous a été envoyé.', 'delivery' => $delivery]);
    }

    // POST /api/auth/forgot-password   (e-mail OU numéro WhatsApp)
    public function forgotPassword(): void
    {
        $d = Request::json();
        $identity = AuthValidator::identify((string) ($d['identifier'] ?? $d['email'] ?? ''));
        if ($identity === null) {
            throw new HttpException(422, AuthValidator::IDENTIFIER_ERROR, ['identifier' => AuthValidator::IDENTIFIER_ERROR]);
        }
        $channel = $identity['type'] === 'email' ? OtpService::CHANNEL_EMAIL : OtpService::CHANNEL_WHATSAPP;

        $user = $this->users->findByIdentity($identity);
        // user_id null si le compte n'existe pas : la réponse reste identique (pas de fuite d'information).
        Session::set('pending_reset', ['user_id' => $user ? (int) $user['id'] : null]);

        if ($user !== null) {
            try {
                $this->otp->issue($user, OtpService::RESET, true, $channel);
            } catch (HttpException $e) {
                // Renvoi trop rapproché ou échec d'envoi : on répond quand même la même chose,
                // pour ne pas révéler si le compte existe.
                error_log('[nFactors] forgot-password : ' . $e->getMessage());
            }
        }

        Response::json([
            'message' => $channel === OtpService::CHANNEL_EMAIL
                ? 'Si un compte existe pour cette adresse, un code de vérification vient d\'être envoyé par e-mail.'
                : 'Si un compte existe pour ce numéro, un code de vérification vient d\'être envoyé par WhatsApp.',
            'channel' => $channel,
        ]);
    }

    // POST /api/auth/reset-password
    public function resetPassword(): void
    {
        $d = Request::json();
        $pending = Session::get('pending_reset');
        if (!is_array($pending)) {
            throw new HttpException(400, 'Session expirée. Recommencez la procédure « mot de passe oublié ».');
        }

        $code = trim((string) ($d['code'] ?? ''));
        if (!AuthValidator::code($code)) {
            throw new HttpException(422, 'Le code doit contenir 6 chiffres.', ['code' => 'Le code doit contenir 6 chiffres.']);
        }
        $errors = AuthValidator::password((string) ($d['password'] ?? ''), (string) ($d['password_confirmation'] ?? ''));
        if ($errors) {
            throw new HttpException(422, 'Veuillez corriger les champs indiqués.', $errors);
        }

        $genericError = new HttpException(401, 'Code invalide ou expiré.', ['code' => 'Code invalide ou expiré.']);
        if ($pending['user_id'] === null) {
            throw $genericError;
        }

        $user = $this->users->findById((int) $pending['user_id']);
        if ($user === null) {
            throw $genericError;
        }

        $result = $this->otp->verify((int) $user['id'], OtpService::RESET, $code);
        if ($result['status'] === 'locked') {
            Session::forget('pending_reset');
            throw new HttpException(403, 'Trop d\'essais. Recommencez la procédure « mot de passe oublié ».');
        }
        if ($result['status'] !== 'ok') {
            throw $genericError;
        }

        $this->users->updatePassword((int) $user['id'], password_hash((string) $d['password'], PASSWORD_DEFAULT));
        $this->history->record((int) $user['id'], Request::ip(), Request::userAgent(), LoginHistory::PASSWORD_RESET);
        Session::forget('pending_reset');

        Response::json(['message' => 'Mot de passe modifié. Vous pouvez vous connecter.']);
    }

    // GET /api/auth/me
    public function me(): void
    {
        $id = Session::get('user_id');
        $user = $id ? $this->users->findById((int) $id) : null;
        if ($user === null) {
            throw new HttpException(401, 'Non connecté.');
        }
        Response::json(['user' => User::toPublic($user)]);
    }

    // POST /api/auth/logout
    public function logout(): void
    {
        Session::destroy();
        Response::json(['message' => 'Vous êtes déconnecté.']);
    }

    // ---------- utilitaires ----------

    private function pendingLoginUser(): array
    {
        $pending = Session::get('pending_login');
        $user = is_array($pending) ? $this->users->findById((int) $pending['user_id']) : null;
        if ($user === null) {
            throw new HttpException(401, 'Session expirée. Veuillez vous reconnecter.');
        }
        return $user;
    }

    private function pendingChannel(): string
    {
        $pending = Session::get('pending_login');
        $channel = is_array($pending) ? ($pending['channel'] ?? OtpService::CHANNEL_BOTH) : OtpService::CHANNEL_BOTH;
        return in_array($channel, [OtpService::CHANNEL_EMAIL, OtpService::CHANNEL_WHATSAPP], true) ? $channel : OtpService::CHANNEL_BOTH;
    }

    private static function maskEmail(string $email): string
    {
        [$local, $domain] = explode('@', $email) + ['', ''];
        return mb_substr($local, 0, 2) . '***@' . $domain;
    }

    private static function maskPhone(string $phone): string
    {
        return substr($phone, 0, 4) . str_repeat('*', max(0, strlen($phone) - 6)) . substr($phone, -2);
    }
}
