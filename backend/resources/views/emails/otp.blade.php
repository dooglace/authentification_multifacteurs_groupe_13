<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>nFactors</title>
</head>
<body style="margin:0;padding:0;background:#f3eff8;font-family:Arial,Helvetica,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3eff8;padding:32px 12px;">
    <tr>
        <td align="center">
            <table role="presentation" width="480" cellpadding="0" cellspacing="0" style="max-width:480px;width:100%;background:#ffffff;border-radius:16px;overflow:hidden;">
                <tr>
                    <td style="background:linear-gradient(180deg,#9a05f0,#4a0a6b);background-color:#6d08a8;padding:28px 32px;color:#ffffff;">
                        <div style="font-size:26px;font-weight:800;letter-spacing:.5px;">nFactors</div>
                    </td>
                </tr>
                <tr>
                    <td style="padding:32px;color:#2b2b2b;">
                        <p style="margin:0 0 12px;font-size:16px;">Bonjour {{ $prenom }},</p>
                        <p style="margin:0 0 24px;font-size:15px;line-height:1.5;color:#555;">
                            @if ($isReset)
                                Voici votre code pour réinitialiser votre mot de passe :
                            @else
                                Voici votre code pour terminer votre connexion :
                            @endif
                        </p>
                        <div style="text-align:center;margin:0 0 24px;">
                            <span style="display:inline-block;font-size:34px;font-weight:700;letter-spacing:10px;color:#4a0a6b;background:#f3eff8;border-radius:12px;padding:16px 24px;">{{ $code }}</span>
                        </div>
                        <p style="margin:0 0 8px;font-size:14px;color:#555;">Ce code expire dans <strong>{{ $ttlMinutes }} minutes</strong> et ne fonctionne qu'une seule fois.</p>
                        <p style="margin:0;font-size:13px;color:#888;">Si vous n'êtes pas à l'origine de cette demande, ignorez ce message et ne partagez jamais ce code.</p>
                    </td>
                </tr>
            </table>
        </td>
    </tr>
</table>
</body>
</html>
