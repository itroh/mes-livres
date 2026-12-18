// Les erreurs de connexion de Supabase, dites avec les mots de l'appli (vouvoiement, phrases courtes).
const MESSAGES: Record<string, string> = {
  invalid_credentials: "L'e-mail ou le mot de passe ne correspond pas. Vérifiez-les et réessayez.",
  email_not_confirmed: "Votre adresse n'est pas encore confirmée. Ouvrez le lien reçu par e-mail, puis reconnectez-vous.",
  user_already_exists: "Un compte existe déjà avec cet e-mail. Connectez-vous plutôt.",
  weak_password: "Ce mot de passe est trop faible. Choisissez-en un d'au moins 8 caractères.",
  over_email_send_rate_limit: "Trop d'e-mails envoyés en peu de temps. Réessayez dans une heure.",
  over_request_rate_limit: "Trop d'essais en peu de temps. Patientez un moment, puis réessayez.",
  same_password: "C'est déjà votre mot de passe. Choisissez-en un autre.",
  otp_expired: "Ce lien n'est plus valable. Demandez-en un nouveau.",
  reseau: "Impossible de joindre le serveur. Vérifiez votre connexion, puis réessayez.",
};

export const messageErreur = (code: string | undefined) =>
  (code && MESSAGES[code]) ?? "Une erreur inattendue est survenue. Réessayez dans un instant.";
