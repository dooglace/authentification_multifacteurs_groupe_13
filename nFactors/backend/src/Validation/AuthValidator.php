<?php
declare(strict_types=1);

namespace App\Validation;

/** Règles de validation des formulaires. Retourne un tableau [champ => message d'erreur]. */
final class AuthValidator
{
    public static function register(array $d): array
    {
        $e = [];
        $nom    = trim((string) ($d['nom'] ?? ''));
        $prenom = trim((string) ($d['prenom'] ?? ''));

        if ($nom === '' || mb_strlen($nom) > 100)       $e['nom'] = 'Le nom est obligatoire (100 caractères max).';
        if ($prenom === '' || mb_strlen($prenom) > 100) $e['prenom'] = 'Le prénom est obligatoire (100 caractères max).';

        $wa = self::normalizePhone((string) ($d['whatsapp'] ?? ''));
        if (!preg_match('/^\+[1-9]\d{7,14}$/', $wa)) {
            $e['whatsapp'] = 'Numéro invalide. Utilisez le format international avec l\'indicatif du pays, ex : +33 6 12 34 56 78.';
        }

        $email = strtolower(trim((string) ($d['email'] ?? '')));
        if (!filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($email) > 190) {
            $e['email'] = 'Adresse e-mail invalide.';
        }

        $e += self::password((string) ($d['password'] ?? ''), (string) ($d['password_confirmation'] ?? ''));
        return $e;
    }

    public static function password(string $password, string $confirmation): array
    {
        $e = [];
        if (strlen($password) < 8 || !preg_match('/[A-Za-z]/', $password) || !preg_match('/\d/', $password)) {
            $e['password'] = 'Le mot de passe doit contenir au moins 8 caractères, avec des lettres et des chiffres.';
        } elseif (strlen($password) > 72) {
            $e['password'] = 'Le mot de passe est trop long (72 caractères max).';
        }
        if ($password !== $confirmation) {
            $e['password_confirmation'] = 'Les mots de passe ne correspondent pas.';
        }
        return $e;
    }

    /**
     * Nettoie un numéro fourni par le sélecteur de pays et le conserve en E.164.
     * Exemple : "+229 01 97 00 00 00" devient "+2290197000000".
     */
    public static function normalizePhone(string $phone): string
    {
        $p = preg_replace('/[\s\-\.\(\)]/', '', trim($phone)) ?? '';
        if (str_starts_with($p, '00')) {
            $p = '+' . substr($p, 2);
        }
        return $p;
    }

    /**
     * Détermine si la saisie est un e-mail ou un numéro WhatsApp.
     * Retourne ['type' => 'email'|'whatsapp', 'value' => valeur normalisée] ou null si ni l'un ni l'autre.
     * Règle : présence d'un "@" => e-mail, sinon => numéro de téléphone (format international).
     */
    public static function identify(string $raw): ?array
    {
        $raw = trim($raw);
        if ($raw === '') {
            return null;
        }

        if (str_contains($raw, '@')) {
            $email = strtolower($raw);
            return filter_var($email, FILTER_VALIDATE_EMAIL) ? ['type' => 'email', 'value' => $email] : null;
        }

        $p = preg_replace('/[\s\-\.\(\)]/', '', $raw) ?? '';
        if (preg_match('/^[1-9]\d{7,14}$/', $p)) {            // "22997000000" => "+22997000000"
            $p = '+' . $p;
        }
        $p = self::normalizePhone($p);
        return preg_match('/^\+[1-9]\d{7,14}$/', $p) ? ['type' => 'whatsapp', 'value' => $p] : null;
    }

    public const IDENTIFIER_ERROR = 'Saisissez une adresse e-mail valide ou sélectionnez votre pays puis saisissez votre numéro WhatsApp.';

    public static function code(string $code): bool
    {
        return (bool) preg_match('/^\d{6}$/', $code);
    }
}
