<?php
declare(strict_types=1);

// Envoi des e-mails (SMTP).
return [
    'host'      => $_ENV['MAIL_HOST'] ?? '',
    'port'      => (int) ($_ENV['MAIL_PORT'] ?? 587),
    'user'      => $_ENV['MAIL_USER'] ?? '',
    'pass'      => $_ENV['MAIL_PASS'] ?? '',
    'from'      => ($_ENV['MAIL_FROM'] ?? '') !== '' ? $_ENV['MAIL_FROM'] : ($_ENV['MAIL_USER'] ?? ''),
    'from_name' => $_ENV['MAIL_FROM_NAME'] ?? 'nFactors',
];
