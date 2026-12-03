// Configuración pública de CardPrix (no contiene secretos: la seguridad está en firestore.rules).
export const SITE = {
  nombre: "CardPrix",
  zona: "Jaén",
  contactoAdmin: "sersanfue@gmail.com",
};
// Se rellena al crear el proyecto de Firebase.
export const FIREBASE_CONFIG = null;
// Cuenta(s) moderadoras (UID de Firebase). Debe coincidir con firestore.rules.
export const ADMIN_UIDS = [];
