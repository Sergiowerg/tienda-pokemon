// Configuración pública de CardPrix (no contiene secretos: la seguridad está en firestore.rules).
export const SITE = {
  nombre: "CardPrix",
  zona: "Jaén",
  contactoAdmin: "sersanfue@gmail.com",
};
// Se rellena al crear el proyecto de Firebase.
export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyDZZlQpd57bJo4UWksD5Q43sUhavXflcRw",
  authDomain: "cardprix-jaen-23380.firebaseapp.com",
  projectId: "cardprix-jaen-23380",
  appId: "1:948194699924:web:9e28a399916459492ca281",
};
// Cuenta(s) moderadoras (UID de Firebase). Debe coincidir con firestore.rules.
export const ADMIN_UIDS = ["8faIKWDkjNcUSqPZ3Q0jFJ9BYPC2"];
