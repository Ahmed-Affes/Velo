-- ============================================================================
-- VéloSf — Jeu de données complet (Seed 0 → 100)
-- Remplit toutes les tables de la base avec des données cohérentes pour tester
-- chaque écran (/login, /admin, /technicien, /borne).
--
-- Comptes générés :
--   Responsable : Matricule 1001 | Mot de passe : admin123
--   Technicien  : Matricule 3001 | Mot de passe : tech123
--   Technicien  : Matricule 3002 | Mot de passe : tech123
--
-- Cartes Abonnés (/borne, code PIN direct) :
--   Amine Karray     : PIN 1111 (Actif — location en cours sur VSF-000008)
--   Sarra Ben Salah  : PIN 2222 (Actif — libre pour louer)
--   Youssef Mansouri : PIN 3333 (Carte bloquée — à débloquer côté admin)
-- ============================================================================

BEGIN;

-- 0. Remise à zéro préalable pour rendre le script ré-exécutable
TRUNCATE TABLE
  ordres_mission,
  etapes_itineraire,
  itineraires,
  controles_journaliers,
  reparations,
  reclamations,
  locations,
  cartes_courte_duree,
  cartes_adhesion,
  utilisateurs,
  velos,
  camions,
  fournisseurs,
  types_velo,
  stations,
  entrepots,
  personnel
RESTART IDENTITY CASCADE;

-- 1. PERSONNEL
INSERT INTO personnel (matricule, nom, prenom, tel, role, specialite, password_hash, actif)
VALUES
  (1001, 'Affes', 'Ahmed', '+216 20 100 100', 'RESPONSABLE', NULL, crypt('admin123', gen_salt('bf', 10)), TRUE),
  (3001, 'Bahloul', 'Momtez', '+216 22 114 455', 'TECHNICIEN', 'Freins & Transmission', crypt('tech123', gen_salt('bf', 10)), TRUE),
  (3002, 'Trabelsi', 'Yassine', '+216 25 334 455', 'TECHNICIEN', 'Électrique & Batterie', crypt('tech123', gen_salt('bf', 10)), TRUE);

-- 2. ENTREPÔTS
INSERT INTO entrepots (nom, adresse)
VALUES
  ('Entrepôt Central Sfax', 'Route de Tunis Km 2, Sfax'),
  ('Dépôt Portuaire', 'Zone Portuaire, Sfax');

-- 3. STATIONS (nb_velos_actuel est maintenu automatiquement par le trigger sur velos)
INSERT INTO stations (nom, adresse, capacite, id_entrepot, latitude, longitude, map_x, map_y, borne_hors_service, lecteur_en_panne)
VALUES
  ('Bab Diwan – Médina', 'Place Bab Diwan, Médina de Sfax', 6, 1, 34.7362, 10.7614, 48, 56, FALSE, FALSE),
  ('Port de Sfax', 'Avenue Habib Maazoun, Port de Sfax', 12, 2, 34.7318, 10.7675, 62, 68, FALSE, FALSE),
  ('Gare SNCFT', 'Place de la Gare, Centre-Ville Sfax', 14, 1, 34.7385, 10.7582, 42, 48, FALSE, FALSE),
  ('Technopôle de Sfax', 'Route de Tunis Km 10, Sakiet Ezzit', 16, 1, 34.8124, 10.7540, 52, 22, FALSE, FALSE),
  ('Cité El Habib', 'Route de Gabès Km 3, Sfax', 10, 2, 34.7190, 10.7412, 28, 76, FALSE, FALSE);

-- 4. TYPES DE VÉLO
INSERT INTO types_velo (libelle)
VALUES
  ('Urbain'),
  ('Électrique (VAE)'),
  ('Cargo');

-- 5. FOURNISSEURS
INSERT INTO fournisseurs (nom, adresse, tel, archive)
VALUES
  ('Sfax Cycles Pro', 'Avenue Habib Bourguiba, Sfax', '+216 74 221 330', FALSE),
  ('Maghreb Mobilité', 'Route de Gabès Km 4, Sfax', '+216 74 445 890', FALSE);

-- 6. CAMIONS
INSERT INTO camions (immatriculation, modele, capacite, kilometrage, disponible, id_entrepot)
VALUES
  ('145 TUN 2024', 'Renault Master', 12, 42500, TRUE, 1),
  ('253 TUN 1', 'Iveco Daily', 10, 18900, TRUE, 2);

-- 7. PARC DE VÉLOS (couvre tous les états : DISPONIBLE, LOUE, EN_PANNE, EN_REPARATION, REFORME)
INSERT INTO velos (num_serie, couleur, couleur_hex, date_acquisition, etat, motif_reforme, motif_reforme_detail, date_reforme, id_type, id_fournisseur, id_station, emplacement_dock, immatriculation_camion)
VALUES
  ('VSF-000001', 'Bleu Mer', '#0E5A6B', CURRENT_DATE - 90, 'DISPONIBLE', NULL, NULL, NULL, 1, 1, 1, 1, NULL),
  ('VSF-000002', 'Safran', '#F0A42B', CURRENT_DATE - 80, 'DISPONIBLE', NULL, NULL, NULL, 2, 1, 1, 2, NULL),
  ('VSF-000003', 'Olive', '#5E7B3A', CURRENT_DATE - 70, 'DISPONIBLE', NULL, NULL, NULL, 1, 2, 2, 1, NULL),
  ('VSF-000004', 'Terracotta', '#C8553D', CURRENT_DATE - 60, 'DISPONIBLE', NULL, NULL, NULL, 2, 2, 3, 1, NULL),
  ('VSF-000005', 'Encre', '#14232B', CURRENT_DATE - 50, 'DISPONIBLE', NULL, NULL, NULL, 1, 1, 4, 1, NULL),
  ('VSF-000006', 'Brume', '#9DB8BF', CURRENT_DATE - 45, 'DISPONIBLE', NULL, NULL, NULL, 3, 2, 4, 2, NULL),
  ('VSF-000007', 'Bleu Mer', '#0E5A6B', CURRENT_DATE - 40, 'DISPONIBLE', NULL, NULL, NULL, 1, 1, 1, 3, NULL),
  ('VSF-000014', 'Safran', '#F0A42B', CURRENT_DATE - 38, 'DISPONIBLE', NULL, NULL, NULL, 1, 1, 1, 4, NULL),
  ('VSF-000015', 'Olive', '#5E7B3A', CURRENT_DATE - 36, 'DISPONIBLE', NULL, NULL, NULL, 2, 2, 1, 5, NULL),
  ('VSF-000008', 'Safran', '#F0A42B', CURRENT_DATE - 35, 'LOUE', NULL, NULL, NULL, 1, 1, NULL, NULL, NULL),
  ('VSF-000009', 'Olive', '#5E7B3A', CURRENT_DATE - 30, 'LOUE', NULL, NULL, NULL, 2, 2, NULL, NULL, NULL),
  ('VSF-000010', 'Terracotta', '#C8553D', CURRENT_DATE - 25, 'EN_PANNE', NULL, NULL, NULL, 1, 1, 2, 2, NULL),
  ('VSF-000011', 'Encre', '#14232B', CURRENT_DATE - 20, 'EN_REPARATION', NULL, NULL, NULL, 2, 2, NULL, NULL, NULL),
  ('VSF-000012', 'Brume', '#9DB8BF', CURRENT_DATE - 180, 'REFORME', 'IRREPARABLE', 'Châssis tordu suite à un accident de circulation.', CURRENT_DATE - 3, 1, 1, NULL, NULL, NULL),
  ('VSF-000013', 'Terracotta', '#C8553D', CURRENT_DATE - 120, 'EN_PANNE', NULL, NULL, NULL, 1, 2, NULL, NULL, NULL);

-- 8. UTILISATEURS (3 Abonnés + 2 Occasionnels)
INSERT INTO utilisateurs (nom, prenom, cin, tel, type_utilisateur, date_adhesion)
VALUES
  ('Karray', 'Amine', '11223344', '+216 22 111 222', 'ABONNE', CURRENT_DATE - 60),
  ('Ben Salah', 'Sarra', '22334455', '+216 23 444 555', 'ABONNE', CURRENT_DATE - 30),
  ('Mansouri', 'Youssef', '33445566', '+216 24 777 888', 'ABONNE', CURRENT_DATE - 15),
  ('Abdelli', 'Wacim', '21777885', '+216 21 666 374', 'OCCASIONNEL', NULL),
  ('Chaabane', 'Mariem', '55667788', '+216 29 888 999', 'OCCASIONNEL', NULL);

-- 9. CARTES D'ADHÉSION (PINs : 1111, 2222, 3333)
INSERT INTO cartes_adhesion (id_utilisateur, date_emission, date_expiration, code_secret_hash, active, bloquee, tentatives_erronees)
VALUES
  (1, CURRENT_DATE - 60, CURRENT_DATE + 305, crypt('1111', gen_salt('bf', 10)), TRUE, FALSE, 0),
  (2, CURRENT_DATE - 30, CURRENT_DATE + 180, crypt('2222', gen_salt('bf', 10)), TRUE, FALSE, 0),
  (3, CURRENT_DATE - 15, CURRENT_DATE + 350, crypt('3333', gen_salt('bf', 10)), TRUE, TRUE, 3);

-- 10. CARTES COURTE DURÉE (Occasionnels)
INSERT INTO cartes_courte_duree (id_utilisateur, date_emission, frais_exploitation, montant_garantie, retenue, duree_location_min, id_station_destination_prevue, garantie_restituee, active, mode_paiement, reference_paiement)
VALUES
  (4, NOW() - INTERVAL '20 minutes', 3.000, 30.000, 0.000, 60, 3, FALSE, TRUE, 'CARTE_BANCAIRE', 'TPE-DEMO-1001'),
  (5, NOW() - INTERVAL '1 day', 4.500, 30.000, 0.000, 90, 2, TRUE, FALSE, 'E_DINAR', 'EDN-DEMO-1002');

-- 11. LOCATIONS (2 en cours + 1 historique)
INSERT INTO locations (id_utilisateur, num_serie, num_carte_adhesion, num_carte_courte_duree, id_station_depart, id_station_arrivee_reelle, id_station_destination_prevue, date_heure_debut, date_heure_fin, velo_restitue_en_mauvais_etat)
VALUES
  (1, 'VSF-000008', 1, NULL, 1, NULL, NULL, NOW() - INTERVAL '25 minutes', NULL, FALSE),
  (4, 'VSF-000009', NULL, 1, 1, NULL, 3, NOW() - INTERVAL '20 minutes', NULL, FALSE),
  (5, 'VSF-000002', NULL, 2, 3, 2, 2, NOW() - INTERVAL '1 day', NOW() - INTERVAL '23 hours', FALSE);

-- 12. RÉCLAMATIONS
INSERT INTO reclamations (num_serie, matricule_technicien, date_reclamation, diagnostic, traitee)
VALUES
  ('VSF-000010', 3001, NOW() - INTERVAL '2 hours', 'Freins arrière desserrés et patins usés.', FALSE),
  ('VSF-000011', 3002, NOW() - INTERVAL '1 day', 'Batterie ne charge plus et câble dérailleur endommagé.', TRUE),
  ('VSF-000001', 3001, NOW() - INTERVAL '5 days', 'Chaîne détendue et bruit sur le pédalier.', TRUE),
  ('VSF-000013', 3001, NOW() - INTERVAL '2 days', 'Choc violent roue avant et cadre fissuré.', TRUE);

-- 13. RÉPARATIONS (EN_COURS avec pièces manquantes, TERMINEE réparé, TERMINEE irréparable)
INSERT INTO reparations (id_reclamation, matricule_technicien, date_planifiee, date_realisation, statut, compte_rendu, pieces_manquantes)
VALUES
  (2, 3002, CURRENT_DATE, NULL, 'EN_COURS', 'En attente de réception du câble dérailleur et connecteur batterie.', TRUE),
  (3, 3001, CURRENT_DATE - 4, CURRENT_DATE - 3, 'TERMINEE', 'Remise en tension chaîne et lubrification complète de la transmission.', FALSE),
  (4, 3001, CURRENT_DATE - 1, CURRENT_DATE, 'TERMINEE', 'Cadre fissuré au niveau du boîtier de pédalier — vélo irréparable.', FALSE);

-- 14. CONTRÔLES JOURNALIERS (aujourd'hui)
INSERT INTO controles_journaliers (num_serie, matricule_technicien, date_controle, bon_etat, id_reclamation)
VALUES
  ('VSF-000001', 3001, CURRENT_DATE, TRUE, NULL),
  ('VSF-000002', 3001, CURRENT_DATE, TRUE, NULL),
  ('VSF-000010', 3001, CURRENT_DATE, FALSE, 1);

-- 15. ITINÉRAIRES, ÉTAPES & ORDRES DE MISSION
INSERT INTO itineraires (date_itineraire, matricule_responsable, brouillon)
VALUES
  (CURRENT_DATE - 1, 1001, FALSE),
  (CURRENT_DATE, 1001, FALSE);

INSERT INTO etapes_itineraire (id_itineraire, ordre, action, id_station, nb_velos, effectuee, nb_velos_reel, motif_ecart, completed_at)
VALUES
  (1, 1, 'PRENDRE', 2, 1, TRUE, 1, NULL, NOW() - INTERVAL '1 day' + INTERVAL '25 minutes'),
  (1, 2, 'DEPOSER', 4, 1, TRUE, 1, NULL, NOW() - INTERVAL '1 day' + INTERVAL '48 minutes'),
  (2, 1, 'PRENDRE', 4, 1, FALSE, NULL, NULL, NULL),
  (2, 2, 'DEPOSER', 5, 1, FALSE, NULL, NULL, NULL);

INSERT INTO ordres_mission (id_itineraire, matricule_technicien, immatriculation_camion, matricule_responsable, date_mission, statut)
VALUES
  (1, 3001, '253 TUN 1', 1001, CURRENT_DATE - 1, 'TERMINE'),
  (2, 3002, '145 TUN 2024', 1001, CURRENT_DATE, 'NON_DEMARRE');

COMMIT;
