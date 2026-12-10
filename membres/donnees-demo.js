/* Données FICTIVES pour la démonstration de l'espace membres.
   Aucun de ces noms ne correspond à une vraie personne.
   En production, ces données viennent de Supabase (voir supabase/schema.sql). */

window.DEMO_SEED = {
  users: [
    { id: "u1", nom: "Martine Gagnon", courriel: "martine.gagnon@exemple.com", role: "CA", admin: true, prefs: { courriel: true, push: true } },
    { id: "u2", nom: "Luc Bérubé", courriel: "luc.berube@exemple.com", role: "CA", admin: false, prefs: { courriel: true, push: false } },
    { id: "u3", nom: "Nadia Roy", courriel: "nadia.roy@exemple.com", role: "Entraîneur", admin: false, prefs: { courriel: true, push: true } },
    { id: "u4", nom: "Isabelle Côté", courriel: "isabelle.cote@exemple.com", role: "Parent", admin: false, prefs: { courriel: true, push: false } },
    { id: "u5", nom: "Marc Pelletier", courriel: "marc.pelletier@exemple.com", role: "Parent", admin: false, prefs: { courriel: false, push: true } },
    { id: "u6", nom: "Sophie Lévesque", courriel: "sophie.levesque@exemple.com", role: "Parent", admin: false, prefs: { courriel: true, push: false } },
    { id: "u7", nom: "Kevin Dumais", courriel: "kevin.dumais@exemple.com", role: "Parent", admin: false, prefs: { courriel: true, push: true } },
  ],

  channels: [
    { id: "general", nom: "Général", description: "Annonces et échanges pour tous les membres du club.", tous: true, membres: [] },
    { id: "ca", nom: "Conseil d'administration", description: "Espace réservé au CA : documents, procès-verbaux et discussions.", tous: false, membres: ["u1", "u2"] },
    { id: "entraineurs", nom: "Entraîneurs", description: "Coordination des entraînements et des compétitions.", tous: false, membres: ["u1", "u3"] },
  ],

  // Dates relatives à aujourd'hui (en jours), pour que la démo reste « fraîche ».
  announcements: [
    { id: "a1", jours: -1, auteur: "u1", important: true, titre: "Entraînement annulé ce soir",
      texte: "En raison de la tempête, le bloc sportif est fermé ce soir. L'entraînement est annulé pour tous les groupes. Soyez prudents sur les routes!" },
    { id: "a2", jours: -4, auteur: "u1", important: true, titre: "Congé des Fêtes",
      texte: "Il n'y aura pas d'entraînements pendant le congé scolaire des Fêtes, soit du 23 décembre au 5 janvier. Bonnes vacances à toutes les familles!" },
    { id: "a3", jours: -9, auteur: "u1", important: false, titre: "Compétition régionale à Matane",
      texte: "La prochaine compétition régionale aura lieu à Matane. La liste des nageurs inscrits et l'horaire détaillé sont joints. Le covoiturage s'organise dans le canal Général.",
      fichier: { nom: "Horaire-competition-Matane.pdf", taille: 184000 } },
    { id: "a4", jours: -15, auteur: "u2", important: false, titre: "Rappel : deuxième versement",
      texte: "Pour les familles qui paient en deux versements, le deuxième versement doit être fait en date du 11 janvier. Merci!" },
  ],

  // Explorateur de fichiers : dossiers (parent: null = racine du canal) et fichiers.
  dossiers: [
    { id: "d1", canal: "ca", parent: null, nom: "Procès-verbaux", auteur: "u1", jours: -60 },
    { id: "d2", canal: "ca", parent: "d1", nom: "2026", auteur: "u1", jours: -60 },
    { id: "d3", canal: "ca", parent: null, nom: "Finances", auteur: "u2", jours: -45 },
    { id: "d4", canal: "ca", parent: null, nom: "Règlements et politiques", auteur: "u1", jours: -90 },
    { id: "d5", canal: "general", parent: null, nom: "Horaires des compétitions", auteur: "u1", jours: -30 },
    { id: "d6", canal: "general", parent: null, nom: "Formulaires", auteur: "u1", jours: -30 },
  ],
  fichiers: [
    { id: "f1", canal: "ca", dossier: "d2", nom: "PV-reunion-octobre.pdf", taille: 398000, auteur: "u1", jours: -40 },
    { id: "f2", canal: "ca", dossier: "d2", nom: "PV-reunion-septembre.pdf", taille: 377000, auteur: "u1", jours: -70 },
    { id: "f3", canal: "ca", dossier: "d3", nom: "Budget-2026-2027.xlsx", taille: 52000, auteur: "u2", jours: -44 },
    { id: "f4", canal: "ca", dossier: "d3", nom: "Etats-financiers-2025-2026.pdf", taille: 610000, auteur: "u2", jours: -80 },
    { id: "f5", canal: "ca", dossier: "d4", nom: "Reglements-generaux.pdf", taille: 230000, auteur: "u1", jours: -120 },
    { id: "f6", canal: "ca", dossier: null, nom: "Liste-des-benevoles.xlsx", taille: 31000, auteur: "u1", jours: -12 },
    { id: "f7", canal: "general", dossier: "d5", nom: "Calendrier-competitions-2026-2027.pdf", taille: 145000, auteur: "u1", jours: -28 },
    { id: "f8", canal: "general", dossier: "d6", nom: "Formulaire-autorisation-photo.pdf", taille: 88000, auteur: "u1", jours: -25 },
  ],

  messages: [
    { id: "m1", canal: "general", jours: -9, minutes: 30, auteur: "u4", texte: "Bonjour! Est-ce que quelqu'un aurait de la place pour une nageuse de plus pour Matane? On partirait le vendredi soir." },
    { id: "m2", canal: "general", jours: -9, minutes: 95, auteur: "u7", texte: "Oui, j'ai deux places dans mon auto. Départ vers 17 h du bloc sportif." },
    { id: "m3", canal: "general", jours: -8, minutes: 10, auteur: "u4", texte: "Parfait, merci Kevin! 🙌" },
    { id: "m4", canal: "general", jours: -2, minutes: 0, auteur: "u3", texte: "Petit rappel : apportez votre casque vert du club pour la compétition. Il est obligatoire!" },
    { id: "m5", canal: "ca", jours: -6, minutes: 0, auteur: "u1", texte: "Voici l'ordre du jour de la réunion de jeudi. Ajoutez vos points d'ici mercredi.",
      fichier: { nom: "Ordre-du-jour-decembre.docx", taille: 24000 } },
    { id: "m6", canal: "ca", jours: -6, minutes: 140, auteur: "u2", texte: "Merci! J'ajouterais un point sur la campagne de financement du printemps." },
    { id: "m7", canal: "ca", jours: -3, minutes: 0, auteur: "u1", texte: "Procès-verbal de la dernière réunion, pour approbation.",
      fichier: { nom: "PV-reunion-novembre.pdf", taille: 412000 } },
    { id: "m8", canal: "entraineurs", jours: -5, minutes: 0, auteur: "u3", texte: "Je propose de séparer le groupe des 10 ans et moins en deux couloirs à partir de janvier." },
  ],
};
