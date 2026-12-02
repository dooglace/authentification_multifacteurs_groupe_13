<?php
declare(strict_types=1);

namespace App\Services;

use App\Core\Config;
use PHPMailer\PHPMailer\Exception as MailException;
use PHPMailer\PHPMailer\PHPMailer;

/** Envoi d'e-mails via SMTP (PHPMailer). Retourne true si l'e-mail est parti. */
final class MailService
{
    public function isConfigured(): bool
    {
        return Config::get('mail.host') !== '' && Config::get('mail.user') !== '' && Config::get('mail.pass') !== '';
    }

    public function send(string $to, string $toName, string $subject, string $html, string $text): bool
    {
        if (!$this->isConfigured()) {
            error_log('[nFactors] E-mail non configuré (MAIL_* dans .env) : envoi ignoré.');
            return false;
        }
        if (!class_exists(PHPMailer::class)) {
            error_log('[nFactors] PHPMailer introuvable : lancez "composer install" dans backend/.');
            return false;
        }

        try {
            $mail = new PHPMailer(true);
            $mail->isSMTP();
            $mail->Host       = (string) Config::get('mail.host');
            $mail->Port       = (int) Config::get('mail.port');
            $mail->SMTPAuth   = true;
            $mail->Username   = (string) Config::get('mail.user');
            $mail->Password   = (string) Config::get('mail.pass');
            $mail->SMTPSecure = $mail->Port === 465 ? PHPMailer::ENCRYPTION_SMTPS : PHPMailer::ENCRYPTION_STARTTLS;
            $mail->Timeout    = 15;
            $mail->CharSet    = 'UTF-8';

            $mail->setFrom((string) Config::get('mail.from'), (string) Config::get('mail.from_name'));
            $mail->addAddress($to, $toName);
            $mail->isHTML(true);
            $mail->Subject = $subject;
            $mail->Body    = $html;
            $mail->AltBody = $text;
            $mail->send();
            return true;
        } catch (MailException $e) {
            error_log('[nFactors] Échec envoi e-mail : ' . $e->getMessage());
            return false;
        }
    }
}
