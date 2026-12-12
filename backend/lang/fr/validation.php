<?php

// Messages de validation en français (les règles non listées retombent sur l'anglais).
return [
    'required'  => 'Le champ :attribute est obligatoire.',
    'string'    => 'Le champ :attribute doit être un texte.',
    'email'     => 'Le champ :attribute doit être une adresse e-mail valide.',
    'confirmed' => 'La confirmation du :attribute ne correspond pas.',
    'unique'    => 'Cette valeur de :attribute est déjà utilisée.',
    'regex'     => 'Le format du champ :attribute est invalide.',
    'digits'    => 'Le champ :attribute doit contenir :digits chiffres.',
    'min' => [
        'string' => 'Le champ :attribute doit contenir au moins :min caractères.',
    ],
    'max' => [
        'string' => 'Le champ :attribute ne doit pas dépasser :max caractères.',
    ],
    'password' => [
        'letters' => 'Le :attribute doit contenir au moins une lettre.',
        'mixed'   => 'Le :attribute doit contenir une majuscule et une minuscule.',
        'numbers' => 'Le :attribute doit contenir au moins un chiffre.',
        'symbols' => 'Le :attribute doit contenir au moins un symbole.',
    ],

    'attributes' => [
        'nom'       => 'nom',
        'prenom'    => 'prénom',
        'whatsapp'  => 'numéro WhatsApp',
        'email'     => 'adresse e-mail',
        'password'  => 'mot de passe',
        'code'      => 'code',
        'challenge' => 'demande',
    ],
];
