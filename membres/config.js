/* Configuration de l'espace membres.
   Laissez les deux valeurs vides pour le MODE DÉMO (données fictives, rien n'est envoyé).
   Pour brancher le vrai projet : Supabase → Project Settings → API (ou « Connect »)
     - supabaseUrl : « Project URL », ex. https://abcdefghijkl.supabase.co
     - supabaseKey : la clé « anon public » (ou « publishable »). Elle est faite pour être publique :
                     ce sont les règles de sécurité de la base (supabase/schema.sql) qui protègent les données.
   ⚠ Ne mettez JAMAIS ici la clé « service_role » / « secret ». */

window.OP_CONFIG = {
  supabaseUrl: "https://peaqsogdrghsckylljxo.supabase.co",
  supabaseKey: "sb_publishable_6LrrcjK60mmKNyg-2-BQ4g_kb1L2Br1",
};
