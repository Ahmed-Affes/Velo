"use client";

import { useState } from "react";
import {
  Plus,
  ShieldAlert,
  Unlock,
  RefreshCw,
  Ban,
  KeyRound,
  Pencil,
  Trash2,
  CreditCard,
  UserCheck,
  Eye,
  X,
  Clock,
} from "lucide-react";
import type {
  Utilisateur,
  CarteAdhesion,
  CarteCourteDuree,
  LocationRow,
  Station,
  Personnel,
  RolePersonnel,
} from "@/lib/supabase/types";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import {
  formatDate,
  formatDateTime,
  formatDateTimeSeconds,
  formatTime,
  formatDurationMinutes,
  formatDT,
  formatElapsedSince,
  formatTunisianPhoneInput,
} from "@/lib/format";
import {
  createAbonneAction,
  gererCarteAdhesionAction,
  createPersonnelAction,
  updatePersonnelAction,
  deletePersonnelAction,
  togglePersonnelActifAction,
} from "@/app/actions/admin";

const EXPIRATION_PRESETS = [
  { label: "+1 mois", months: 1 },
  { label: "+2 mois", months: 2 },
  { label: "+3 mois", months: 3 },
  { label: "+6 mois", months: 6 },
  { label: "+1 an", months: 12 },
];

function computeExpiryIso(months: number): string {
  const now = new Date();
  const targetYear = now.getFullYear();
  const targetMonth = now.getMonth() + months;
  const lastDayOfTargetMonth = new Date(
    targetYear,
    targetMonth + 1,
    0
  ).getDate();
  const clampedDay = Math.min(now.getDate(), lastDayOfTargetMonth);
  const d = new Date(targetYear, targetMonth, clampedDay);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function getTomorrowIso(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function AbonnesView({
  utilisateurs,
  cartesAdhesion,
  cartesCourteDuree,
  locations,
  onRefresh,
}: {
  utilisateurs: Utilisateur[];
  cartesAdhesion: CarteAdhesion[];
  cartesCourteDuree: CarteCourteDuree[];
  locations: LocationRow[];
  onRefresh: () => Promise<void>;
}) {
  const [tab, setTab] = useState<"ABONNES" | "OCCASIONNELS">("ABONNES");
  const [search, setSearch] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [nom, setNom] = useState("");
  const [prenom, setPrenom] = useState("");
  const [cin, setCin] = useState("");
  const [tel, setTel] = useState("+216 ");
  const [exp, setExp] = useState(() => computeExpiryIso(12));
  const [msg, setMsg] = useState<string | null>(null);
  const [createdCardInfo, setCreatedCardInfo] = useState<{
    numCarte: number;
    pin: string;
    label?: string;
  } | null>(null);
  const [hidePin, setHidePin] = useState(false);

  const abonnes = utilisateurs
    .filter((u) => u.type_utilisateur === "ABONNE")
    .filter(
      (u) =>
        !search ||
        `${u.nom} ${u.prenom} ${u.cin}`
          .toLowerCase()
          .includes(search.toLowerCase())
    );

  const filteredOccasionnels = cartesCourteDuree.filter((c) => {
    if (!search) return true;
    const u = utilisateurs.find((x) => x.id_utilisateur === c.id_utilisateur);
    return `${u?.nom ?? ""} ${u?.prenom ?? ""} ${u?.cin ?? ""} ${c.num_carte}`
      .toLowerCase()
      .includes(search.toLowerCase());
  });

  const activeCartesCount = cartesAdhesion.filter(
    (c) => c.active && !c.bloquee
  ).length;
  const blockedCartesCount = cartesAdhesion.filter((c) => c.bloquee).length;

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const res = await createAbonneAction({
      nom,
      prenom,
      cin,
      tel,
      dateExpiration: exp,
    });
    if (!res.ok) {
      setMsg(res.error ?? "Erreur");
      return;
    }
    setCreatedCardInfo(
      res.pinClair && res.carte
        ? {
            numCarte: res.carte.num_carte,
            pin: res.pinClair,
            label: `${prenom.trim()} ${nom.trim()}`.trim(),
          }
        : null
    );
    setHidePin(false);
    setNom("");
    setPrenom("");
    setCin("");
    setTel("+216 ");
    setShowNew(false);
    await onRefresh();
  }

  return (
    <div className="space-y-6">
      {/* Bandeau résumé amélioré */}
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="card-sfax-flat p-4">
          <p className="font-mono-sfax text-xs uppercase text-[#0E5A6B]">
            Abonnés
          </p>
          <p className="mt-1 font-mono-sfax text-2xl font-bold">
            {utilisateurs.filter((u) => u.type_utilisateur === "ABONNE").length}
          </p>
        </div>
        <div className="card-sfax-flat p-4">
          <p className="font-mono-sfax text-xs uppercase text-[#5E7B3A]">
            Cartes actives
          </p>
          <p className="mt-1 font-mono-sfax text-2xl font-bold text-[#5E7B3A]">
            {activeCartesCount}
          </p>
        </div>
        <div className="card-sfax-flat p-4">
          <p className="font-mono-sfax text-xs uppercase text-[#C8553D]">
            Cartes bloquées
          </p>
          <p className="mt-1 font-mono-sfax text-2xl font-bold text-[#C8553D]">
            {blockedCartesCount}
          </p>
        </div>
        <div className="card-sfax-flat p-4">
          <p className="font-mono-sfax text-xs uppercase text-[#B8740B]">
            Cartes courte durée
          </p>
          <p className="mt-1 font-mono-sfax text-2xl font-bold text-[#B8740B]">
            {cartesCourteDuree.length}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setTab("ABONNES")}
              className={`inline-flex items-center gap-1.5 rounded-[6px] border-[1.5px] border-[#14232B] px-4 py-2 text-sm font-semibold ${
                tab === "ABONNES" ? "bg-[#0E5A6B] text-white" : "bg-[#FFFDF8]"
              }`}
            >
              <UserCheck className="h-4 w-4" />
              Abonnés ({abonnes.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("OCCASIONNELS")}
              className={`inline-flex items-center gap-1.5 rounded-[6px] border-[1.5px] border-[#14232B] px-4 py-2 text-sm font-semibold ${
                tab === "OCCASIONNELS"
                  ? "bg-[#0E5A6B] text-white"
                  : "bg-[#FFFDF8]"
              }`}
            >
              <CreditCard className="h-4 w-4" />
              Occasionnels ({cartesCourteDuree.length})
            </button>
          </div>

          <input
            type="text"
            placeholder="Filtrer par nom, CIN ou carte..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="rounded-[6px] border-[1.5px] border-[#14232B] bg-[#FFFDF8] px-3 py-2 text-sm"
          />
        </div>

        <button
          type="button"
          onClick={() => {
            setShowNew((v) => !v);
            setCreatedCardInfo(null);
          }}
          className="btn-sfax-primary inline-flex items-center gap-2 px-4 py-2.5 text-sm"
        >
          <Plus className="h-4 w-4" />
          Nouvel abonné
        </button>
      </div>

      {msg && (
        <div className="rounded border border-[#C8553D] bg-[#C8553D]/12 p-3 text-sm text-[#9B3925]">
          {msg}
        </div>
      )}

      {createdCardInfo && (
        <div className="card-sfax border-[#5E7B3A] bg-[#5E7B3A]/10 p-5 space-y-2">
          <p className="font-semibold text-[#3D5223]">
            Code secret (PIN) généré{createdCardInfo.label ? ` — ${createdCardInfo.label}` : ""} (affiché une seule fois) :
          </p>
          <div className="flex items-center gap-3 pt-1">
            <span className="font-mono-sfax text-3xl font-bold">
              {hidePin ? "••••" : createdCardInfo.pin}
            </span>
            <button
              type="button"
              onClick={() => setHidePin((v) => !v)}
              className="btn-sfax-outline px-3 py-1.5 text-xs"
            >
              {hidePin ? "Afficher" : "Masquer"}
            </button>
          </div>
          <p className="text-xs text-[#14232B]/75">
            L&apos;abonné saisit directement ce <strong>code secret à 4 chiffres</strong> sur la borne.
          </p>
        </div>
      )}

      {showNew && (
        <form
          onSubmit={handleCreate}
          className="card-sfax grid items-end gap-4 p-5 md:grid-cols-3"
        >
          <div className="space-y-1">
            <label
              htmlFor="abonne-nom"
              className="block text-xs font-semibold text-[#14232B]"
            >
              Nom
            </label>
            <input
              id="abonne-nom"
              type="text"
              placeholder="Nom"
              value={nom}
              onChange={(e) => setNom(e.target.value)}
              required
              className="w-full rounded border border-[#14232B] bg-[#F6F1E7] px-3 py-2 text-sm"
            />
          </div>
          <div className="space-y-1">
            <label
              htmlFor="abonne-prenom"
              className="block text-xs font-semibold text-[#14232B]"
            >
              Prénom
            </label>
            <input
              id="abonne-prenom"
              type="text"
              placeholder="Prénom"
              value={prenom}
              onChange={(e) => setPrenom(e.target.value)}
              required
              className="w-full rounded border border-[#14232B] bg-[#F6F1E7] px-3 py-2 text-sm"
            />
          </div>
          <div className="space-y-1">
            <label
              htmlFor="abonne-cin"
              className="block text-xs font-semibold text-[#14232B]"
            >
              CIN (8 chiffres)
            </label>
            <input
              id="abonne-cin"
              type="text"
              placeholder="CIN (8 chiffres)"
              value={cin}
              onChange={(e) => setCin(e.target.value.replace(/\D/g, "").slice(0, 8))}
              required
              className="w-full rounded border border-[#14232B] bg-[#F6F1E7] px-3 py-2 font-mono-sfax text-sm"
            />
          </div>
          <div className="space-y-1">
            <label
              htmlFor="abonne-tel"
              className="block text-xs font-semibold text-[#14232B]"
            >
              Téléphone (+216 XX XXX XXX)
            </label>
            <input
              id="abonne-tel"
              type="text"
              value={tel}
              onChange={(e) => setTel(formatTunisianPhoneInput(e.target.value))}
              required
              className="w-full rounded border border-[#14232B] bg-[#F6F1E7] px-3 py-2 font-mono-sfax text-sm"
            />
          </div>
          <div className="space-y-1.5 md:col-span-2">
            <label
              htmlFor="abonne-exp"
              className="block text-xs font-semibold text-[#14232B]"
            >
              Date d&apos;expiration
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <input
                id="abonne-exp"
                type="date"
                min={getTomorrowIso()}
                value={exp}
                onChange={(e) => setExp(e.target.value)}
                required
                className="rounded border border-[#14232B] bg-[#F6F1E7] px-3 py-2 font-mono-sfax text-sm"
              />
              <div className="flex flex-wrap gap-1.5">
                {EXPIRATION_PRESETS.map((preset) => {
                  const targetIso = computeExpiryIso(preset.months);
                  const active = exp === targetIso;
                  return (
                    <button
                      key={preset.months}
                      type="button"
                      onClick={() => setExp(targetIso)}
                      className={`rounded border px-2.5 py-1.5 font-mono-sfax text-xs font-semibold transition-colors ${
                        active
                          ? "border-[#14232B] bg-[#0E5A6B] text-white"
                          : "border-[#14232B] bg-[#F6F1E7] text-[#14232B] hover:bg-[#E3D9C6]"
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          <button
            type="submit"
            className="btn-sfax-primary px-4 py-2 text-sm md:col-span-3"
          >
            Créer la carte d&apos;adhésion
          </button>
        </form>
      )}

      {tab === "ABONNES" ? (
        abonnes.length === 0 ? (
          <div className="card-sfax-flat p-8 text-center text-base text-[#14232B]/70">
            {utilisateurs.some((u) => u.type_utilisateur === "ABONNE")
              ? "Aucun abonné ne correspond à la recherche."
              : "Aucun abonné enregistré pour le moment."}
          </div>
        ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {abonnes.map((u) => {
            const carte = cartesAdhesion.find(
              (c) => c.id_utilisateur === u.id_utilisateur
            );
            const loc = locations.find(
              (l) => l.id_utilisateur === u.id_utilisateur && !l.date_heure_fin
            );
            return (
              <div key={u.id_utilisateur} className="card-sfax space-y-3 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-bold">
                      {u.prenom} {u.nom}
                    </h3>
                    <p className="font-mono-sfax text-sm text-[#0E5A6B]">
                      CIN {u.cin} · {u.tel}
                    </p>
                  </div>
                  {carte && (
                    <span
                      className={`bike-tag border px-2.5 py-1 font-mono-sfax text-xs font-bold ${
                        carte.bloquee
                          ? "border-[#C8553D] bg-[#C8553D]/15 text-[#9B3925]"
                          : !carte.active
                          ? "border-[#7A7A72] bg-[#7A7A72]/15 text-[#474742]"
                          : "border-[#5E7B3A] bg-[#5E7B3A]/15 text-[#3D5223]"
                      }`}
                    >
                      {carte.bloquee
                        ? "BLOQUÉE"
                        : !carte.active
                        ? "DÉSACTIVÉE"
                        : "ACTIVE"}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#E3D9C6] bg-[#F6F1E7] p-3 font-mono-sfax text-sm">
                  <span>
                    Carte <strong>#{carte?.num_carte ?? "—"}</strong> · exp.{" "}
                    {carte ? formatDate(carte.date_expiration) : "—"}
                  </span>
                  <span className="text-xs font-semibold text-[#0E5A6B]">
                    {loc ? `En location : ${loc.num_serie}` : "Aucune location"}
                  </span>
                </div>

                {carte && (
                  <div className="flex flex-wrap gap-2">
                    {carte.bloquee && (
                      <button
                        type="button"
                        onClick={async () => {
                          await gererCarteAdhesionAction(
                            carte.num_carte,
                            "DEBLOQUER"
                          );
                          await onRefresh();
                        }}
                        className="inline-flex items-center gap-1 rounded border border-[#14232B] bg-[#5E7B3A] px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        <Unlock className="h-3.5 w-3.5" /> Débloquer
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        await gererCarteAdhesionAction(
                          carte.num_carte,
                          "RENOUVELER"
                        );
                        await onRefresh();
                      }}
                      className="inline-flex items-center gap-1 rounded border border-[#14232B] bg-[#F6F1E7] px-3 py-1.5 text-xs font-semibold"
                    >
                      <RefreshCw className="h-3.5 w-3.5" /> Renouveler
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const r = await gererCarteAdhesionAction(
                          carte.num_carte,
                          "RESET_PIN"
                        );
                        if (r.pinClair) {
                          setCreatedCardInfo({
                            numCarte: carte.num_carte,
                            pin: r.pinClair,
                            label: `${u.prenom} ${u.nom}`.trim(),
                          });
                          setHidePin(false);
                        }
                        await onRefresh();
                      }}
                      className="inline-flex items-center gap-1 rounded border border-[#14232B] bg-[#F6F1E7] px-3 py-1.5 text-xs font-semibold"
                    >
                      <KeyRound className="h-3.5 w-3.5" /> Reset PIN
                    </button>
                    {carte.active && (
                      <button
                        type="button"
                        onClick={async () => {
                          await gererCarteAdhesionAction(
                            carte.num_carte,
                            "DESACTIVER"
                          );
                          await onRefresh();
                        }}
                        className="inline-flex items-center gap-1 rounded border border-[#C8553D] px-3 py-1.5 text-xs font-semibold text-[#9B3925]"
                      >
                        <Ban className="h-3.5 w-3.5" /> Désactiver
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        )
      ) : (
        <div className="card-sfax-flat overflow-x-auto">
          {filteredOccasionnels.length === 0 ? (
            <div className="p-8 text-center text-base text-[#14232B]/70">
              Aucune carte de courte durée enregistrée pour le moment.
            </div>
          ) : (
            <table className="w-full text-left text-base">
              <thead className="border-b-[1.5px] border-[#14232B] bg-[#F6F1E7] font-mono-sfax text-xs uppercase">
                <tr>
                  <th className="p-3.5">Carte</th>
                  <th className="p-3.5">Usager</th>
                  <th className="p-3.5">CIN</th>
                  <th className="p-3.5">Frais</th>
                  <th className="p-3.5">Garantie</th>
                  <th className="p-3.5">Restituée</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3D9C6]">
                {filteredOccasionnels.map((c) => {
                  const u = utilisateurs.find(
                    (x) => x.id_utilisateur === c.id_utilisateur
                  );
                  return (
                    <tr key={c.num_carte}>
                      <td className="p-3.5 font-mono-sfax font-bold">
                        #{c.num_carte}
                      </td>
                      <td className="p-3.5">
                        {u?.prenom} {u?.nom}
                      </td>
                      <td className="p-3.5 font-mono-sfax">{u?.cin}</td>
                      <td className="p-3.5 font-mono-sfax">
                        {formatDT(Number(c.frais_exploitation))}
                      </td>
                      <td className="p-3.5 font-mono-sfax">
                        {formatDT(Number(c.montant_garantie))}
                      </td>
                      <td className="p-3.5 font-mono-sfax text-sm font-semibold">
                        {c.garantie_restituee ? "Oui" : "En attente"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}

export function LocationsView({
  locations,
  utilisateurs,
  stations,
  cartesCourteDuree,
}: {
  locations: LocationRow[];
  utilisateurs: Utilisateur[];
  stations: Station[];
  cartesCourteDuree: CarteCourteDuree[];
}) {
  const [tab, setTab] = useState<"EN_COURS" | "HISTORIQUE" | "GARANTIES">(
    "EN_COURS"
  );
  const [detailLoc, setDetailLoc] = useState<LocationRow | null>(null);

  const enCours = locations.filter((l) => !l.date_heure_fin);
  const historique = locations.filter((l) => Boolean(l.date_heure_fin));
  const garanties = cartesCourteDuree.filter((c) => !c.garantie_restituee);

  const list = tab === "EN_COURS" ? enCours : historique;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab("EN_COURS")}
          className={`rounded-[6px] border-[1.5px] border-[#14232B] px-4 py-2 text-sm font-semibold ${
            tab === "EN_COURS" ? "bg-[#0E5A6B] text-white" : "bg-[#FFFDF8]"
          }`}
        >
          En cours ({enCours.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("HISTORIQUE")}
          className={`rounded-[6px] border-[1.5px] border-[#14232B] px-4 py-2 text-sm font-semibold ${
            tab === "HISTORIQUE" ? "bg-[#0E5A6B] text-white" : "bg-[#FFFDF8]"
          }`}
        >
          Historique ({historique.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("GARANTIES")}
          className={`rounded-[6px] border-[1.5px] border-[#14232B] px-4 py-2 text-sm font-semibold ${
            tab === "GARANTIES" ? "bg-[#0E5A6B] text-white" : "bg-[#FFFDF8]"
          }`}
        >
          Garanties à suivre ({garanties.length})
        </button>
      </div>

      {tab === "GARANTIES" ? (
        <div className="card-sfax-flat overflow-x-auto">
          {garanties.length === 0 ? (
            <p className="p-8 text-center text-base text-[#14232B]/70">
              Aucune garantie en attente de restitution.
            </p>
          ) : (
          <table className="w-full text-left text-base">
            <thead className="border-b-[1.5px] border-[#14232B] bg-[#F6F1E7] font-mono-sfax text-xs uppercase">
              <tr>
                <th className="p-3.5">Carte</th>
                <th className="p-3.5">Usager</th>
                <th className="p-3.5">Durée choisie</th>
                <th className="p-3.5">Émission</th>
                <th className="p-3.5">Garantie</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3D9C6]">
              {garanties.map((g) => {
                const u = utilisateurs.find(
                  (x) => x.id_utilisateur === g.id_utilisateur
                );
                return (
                  <tr key={g.num_carte}>
                    <td className="p-3.5 font-mono-sfax font-bold">
                      #{g.num_carte}
                    </td>
                    <td className="p-3.5">
                      {u?.prenom} {u?.nom} ({u?.cin})
                      {u?.tel && (
                        <span className="block font-mono-sfax text-xs text-[#0E5A6B]">
                          {u.tel}
                        </span>
                      )}
                    </td>
                    <td className="p-3.5 font-mono-sfax text-sm font-semibold">
                      {formatDurationMinutes(g.duree_location_min)}
                    </td>
                    <td className="p-3.5 font-mono-sfax text-sm">
                      {formatDateTime(g.date_emission)}
                    </td>
                    <td className="p-3.5 font-mono-sfax font-semibold">
                      {formatDT(Number(g.montant_garantie))}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          )}
        </div>
      ) : (
        <div className="card-sfax-flat overflow-x-auto">
          {list.length === 0 ? (
            <p className="p-8 text-center text-base text-[#14232B]/70">
              {tab === "EN_COURS"
                ? "Aucune location en cours pour le moment."
                : "Aucune location dans l'historique."}
            </p>
          ) : (
          <table className="w-full text-left text-base">
            <thead className="border-b-[1.5px] border-[#14232B] bg-[#F6F1E7] font-mono-sfax text-xs uppercase">
              <tr>
                <th className="p-3.5">ID</th>
                <th className="p-3.5">Usager</th>
                <th className="p-3.5">Vélo</th>
                <th className="p-3.5">Trajet (Départ → Arrivée)</th>
                <th className="p-3.5">Durée choisie / Retour prévu</th>
                <th className="p-3.5">Temps écoulé / Horaires</th>
                <th className="p-3.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3D9C6]">
              {list.map((l) => {
                const u = utilisateurs.find(
                  (x) => x.id_utilisateur === l.id_utilisateur
                );
                const carteOcc = l.num_carte_courte_duree
                  ? cartesCourteDuree.find(
                      (c) => c.num_carte === l.num_carte_courte_duree
                    )
                  : undefined;
                const departNom =
                  stations.find((s) => s.id_station === l.id_station_depart)
                    ?.nom ?? `Station #${l.id_station_depart}`;
                const arriveeNom = l.id_station_arrivee_reelle
                  ? stations.find(
                      (s) => s.id_station === l.id_station_arrivee_reelle
                    )?.nom
                  : null;
                const prevueNom = l.id_station_destination_prevue
                  ? stations.find(
                      (s) => s.id_station === l.id_station_destination_prevue
                    )?.nom
                  : null;

                const startMs = new Date(l.date_heure_debut).getTime();
                const endMs = l.date_heure_fin
                  ? new Date(l.date_heure_fin).getTime()
                  : Date.now();
                const elapsedMin = Math.max(0, Math.floor((endMs - startMs) / 60000));
                const chosenMin = carteOcc?.duree_location_min ?? null;
                const expectedReturnDate = chosenMin
                  ? new Date(startMs + chosenMin * 60000)
                  : null;
                const lateMin =
                  chosenMin !== null && elapsedMin > chosenMin
                    ? elapsedMin - chosenMin
                    : 0;
                const over24h = !l.date_heure_fin && endMs - startMs > 24 * 3600 * 1000;

                return (
                  <tr key={l.id_location} className="hover:bg-[#F6F1E7]/60">
                    <td className="p-3.5 font-mono-sfax font-bold">
                      #{l.id_location}
                    </td>
                    <td className="p-3.5">
                      <div>
                        <span className="font-medium">
                          {u?.prenom} {u?.nom}
                        </span>{" "}
                        <span className="ml-1 rounded border border-[#14232B] px-1.5 py-0.5 font-mono-sfax text-xs">
                          {u?.type_utilisateur}
                        </span>
                      </div>
                      {u && (
                        <span className="block font-mono-sfax text-xs text-[#0E5A6B]">
                          {u.tel} · CIN {u.cin}
                        </span>
                      )}
                    </td>
                    <td className="p-3.5">
                      <span className="font-mono-sfax font-semibold">
                        {l.num_serie}
                      </span>
                      {l.velo_restitue_en_mauvais_etat && (
                        <span className="mt-1 block w-fit rounded bg-[#C8553D] px-2 py-0.5 font-mono-sfax text-[10px] font-semibold text-white">
                          Endommagé au retour
                        </span>
                      )}
                    </td>
                    <td className="p-3.5 text-sm">
                      <p className="font-medium">{departNom}</p>
                      {arriveeNom ? (
                        <p className="text-xs font-semibold text-[#5E7B3A]">
                          → Arrivée : {arriveeNom}
                        </p>
                      ) : prevueNom ? (
                        <p className="text-xs text-[#0E5A6B]">
                          → Prévue : {prevueNom}
                        </p>
                      ) : (
                        <p className="text-xs text-[#14232B]/55">
                          → Destination libre
                        </p>
                      )}
                    </td>
                    <td className="p-3.5 text-sm">
                      {chosenMin !== null && expectedReturnDate ? (
                        <div className="space-y-0.5">
                          <p className="font-mono-sfax font-bold text-[#0E5A6B]">
                            {formatDurationMinutes(chosenMin)}
                          </p>
                          <p className="font-mono-sfax text-xs text-[#14232B]/75">
                            Retour prévu : {formatTime(expectedReturnDate)}
                          </p>
                          {lateMin > 0 && (
                            <span className="inline-block rounded bg-[#C8553D]/15 px-1.5 py-0.5 font-mono-sfax text-xs font-bold text-[#9B3925]">
                              Retard +{formatDurationMinutes(lateMin)}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="font-mono-sfax text-xs text-[#14232B]/70">
                          Abonné (carte #{l.num_carte_adhesion ?? "—"})
                        </span>
                      )}
                    </td>
                    <td className="p-3.5 font-mono-sfax text-sm">
                      <div>
                        {l.date_heure_fin ? (
                          <span className="font-semibold">
                            Durée : {formatDurationMinutes(elapsedMin)}
                          </span>
                        ) : (
                          <span className="font-semibold">
                            {formatElapsedSince(l.date_heure_debut)}
                          </span>
                        )}
                        {over24h && (
                          <span className="ml-2 inline-flex items-center gap-1 font-bold text-[#C8553D]">
                            <ShieldAlert className="h-4 w-4" /> &gt; 24h
                          </span>
                        )}
                      </div>
                      <span className="block text-xs text-[#14232B]/70">
                        Début : {formatDateTime(l.date_heure_debut)}
                        {l.date_heure_fin
                          ? ` · Fin : ${formatTime(l.date_heure_fin)}`
                          : ""}
                      </span>
                    </td>
                    <td className="p-3.5">
                      <button
                        type="button"
                        onClick={() => setDetailLoc(l)}
                        className="inline-flex items-center gap-1 rounded border border-[#14232B] bg-[#F6F1E7] px-2.5 py-1.5 text-xs font-semibold hover:bg-[#E3D9C6]"
                      >
                        <Eye className="h-3.5 w-3.5" /> Détails
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          )}
        </div>
      )}

      {/* Modale Détails d'une Location */}
      {detailLoc && (() => {
        const u = utilisateurs.find(
          (x) => x.id_utilisateur === detailLoc.id_utilisateur
        );
        const carteOcc = detailLoc.num_carte_courte_duree
          ? cartesCourteDuree.find(
              (c) => c.num_carte === detailLoc.num_carte_courte_duree
            )
          : undefined;
        const departNom =
          stations.find((s) => s.id_station === detailLoc.id_station_depart)
            ?.nom ?? `Station #${detailLoc.id_station_depart}`;
        const prevueNom = detailLoc.id_station_destination_prevue
          ? stations.find(
              (s) => s.id_station === detailLoc.id_station_destination_prevue
            )?.nom
          : null;
        const arriveeNom = detailLoc.id_station_arrivee_reelle
          ? stations.find(
              (s) => s.id_station === detailLoc.id_station_arrivee_reelle
            )?.nom
          : null;

        const startMs = new Date(detailLoc.date_heure_debut).getTime();
        const endMs = detailLoc.date_heure_fin
          ? new Date(detailLoc.date_heure_fin).getTime()
          : Date.now();
        const elapsedMin = Math.max(0, Math.floor((endMs - startMs) / 60000));
        const chosenMin = carteOcc?.duree_location_min ?? null;
        const expectedReturn = chosenMin
          ? new Date(startMs + chosenMin * 60000)
          : null;
        const lateMin =
          chosenMin !== null && elapsedMin > chosenMin
            ? elapsedMin - chosenMin
            : 0;

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#14232B]/55 p-4">
            <div className="card-sfax max-h-[90vh] w-full max-w-2xl overflow-y-auto p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-[#E3D9C6] pb-3">
                <div>
                  <span className="font-mono-sfax text-xs uppercase text-[#0E5A6B]">
                    Détails Location · {detailLoc.date_heure_fin ? "Terminée" : "En cours"}
                  </span>
                  <h3 className="text-2xl font-bold">
                    Location #{detailLoc.id_location} — {detailLoc.num_serie}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setDetailLoc(null)}
                  className="rounded p-1 hover:bg-[#E3D9C6]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-[6px] border border-[#14232B] bg-[#F6F1E7] p-4 space-y-1">
                  <p className="font-mono-sfax text-xs uppercase text-[#0E5A6B]">
                    Usager
                  </p>
                  <p className="text-base font-bold">
                    {u?.prenom} {u?.nom} ({u?.type_utilisateur})
                  </p>
                  <p className="font-mono-sfax text-sm text-[#14232B]/80">
                    CIN : {u?.cin ?? "—"} · Tél : {u?.tel ?? "—"}
                  </p>
                  <p className="font-mono-sfax text-xs text-[#0E5A6B]">
                    {detailLoc.num_carte_courte_duree
                      ? `Carte courte durée #${detailLoc.num_carte_courte_duree}`
                      : `Carte d'adhésion #${detailLoc.num_carte_adhesion ?? "—"}`}
                  </p>
                </div>

                <div className="rounded-[6px] border border-[#14232B] bg-[#F6F1E7] p-4 space-y-1">
                  <p className="font-mono-sfax text-xs uppercase text-[#0E5A6B]">
                    Temps &amp; Durée
                  </p>
                  <p className="inline-flex items-center gap-1.5 font-mono-sfax text-sm font-bold">
                    <Clock className="h-4 w-4 text-[#0E5A6B]" />
                    {chosenMin !== null
                      ? `Durée choisie : ${formatDurationMinutes(chosenMin)}`
                      : "Durée libre (Abonné)"}
                  </p>
                  <p className="font-mono-sfax text-xs">
                    Début : {formatDateTimeSeconds(detailLoc.date_heure_debut)}
                  </p>
                  {expectedReturn && (
                    <p className="font-mono-sfax text-xs">
                      Retour prévu : {formatDateTimeSeconds(expectedReturn)}
                    </p>
                  )}
                  <p className="font-mono-sfax text-xs">
                    {detailLoc.date_heure_fin
                      ? `Fin réelle : ${formatDateTimeSeconds(detailLoc.date_heure_fin)} (${formatDurationMinutes(elapsedMin)})`
                      : `Temps écoulé : ${formatDurationMinutes(elapsedMin)}`}
                  </p>
                  {lateMin > 0 && (
                    <p className="font-mono-sfax text-xs font-bold text-[#C8553D]">
                      Dépassement : +{formatDurationMinutes(lateMin)}
                    </p>
                  )}
                </div>
              </div>

              <div className="rounded-[6px] border border-[#E3D9C6] bg-[#FFFDF8] p-4 space-y-1.5">
                <p className="font-mono-sfax text-xs uppercase text-[#0E5A6B]">
                  Trajet &amp; État du vélo
                </p>
                <p className="text-sm">
                  <strong>Départ :</strong> {departNom}
                </p>
                {prevueNom && (
                  <p className="text-sm">
                    <strong>Destination prévue :</strong> {prevueNom}
                  </p>
                )}
                <p className="text-sm">
                  <strong>Arrivée réelle :</strong> {arriveeNom ?? "En cours"}
                </p>
                {detailLoc.date_heure_fin && (
                  <p className="text-sm">
                    <strong>État au retour :</strong>{" "}
                    <span
                      className={
                        detailLoc.velo_restitue_en_mauvais_etat
                          ? "font-semibold text-[#C8553D]"
                          : "font-semibold text-[#5E7B3A]"
                      }
                    >
                      {detailLoc.velo_restitue_en_mauvais_etat
                        ? "Restitué endommagé"
                        : "Bon état"}
                    </span>
                  </p>
                )}
              </div>

              {carteOcc && (
                <div className="rounded-[6px] border border-[#14232B] bg-[#F6F1E7] p-4 space-y-1.5">
                  <p className="font-mono-sfax text-xs uppercase text-[#0E5A6B]">
                    Paiement &amp; Garantie
                  </p>
                  <div className="grid gap-2 font-mono-sfax text-sm sm:grid-cols-3">
                    <div>
                      <span className="block text-xs text-[#14232B]/70">Frais</span>
                      <strong>{formatDT(Number(carteOcc.frais_exploitation))}</strong>
                    </div>
                    <div>
                      <span className="block text-xs text-[#14232B]/70">Garantie</span>
                      <strong>{formatDT(Number(carteOcc.montant_garantie))}</strong>
                    </div>
                    <div>
                      <span className="block text-xs text-[#14232B]/70">Retenue / Statut</span>
                      <strong>
                        {formatDT(Number(carteOcc.retenue))} ·{" "}
                        {carteOcc.garantie_restituee ? "Restituée" : "En attente"}
                      </strong>
                    </div>
                  </div>
                  <p className="font-mono-sfax text-xs text-[#14232B]/75">
                    Mode : {carteOcc.mode_paiement} · Réf : {carteOcc.reference_paiement}
                  </p>
                </div>
              )}
            </div>
          </div>
        );
      })()}
    </div>
  );
}

export function PersonnelView({
  personnel,
  onRefresh,
}: {
  personnel: Personnel[];
  onRefresh: () => Promise<void>;
}) {
  const [tab, setTab] = useState<RolePersonnel>("TECHNICIEN");
  const [showNew, setShowNew] = useState(false);
  const [editing, setEditing] = useState<Personnel | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Personnel | null>(null);

  const [matricule, setMatricule] = useState("");
  const [nom, setNom] = useState("");
  const [prenom, setPrenom] = useState("");
  const [tel, setTel] = useState("+216 ");
  const [specialite, setSpecialite] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [createdCreds, setCreatedCreds] = useState<{
    matricule: number;
    nom: string;
    prenom: string;
    password: string;
    role: RolePersonnel;
  } | null>(null);

  const list = personnel.filter((p) => p.role === tab);

  function startEdit(p: Personnel) {
    setEditing(p);
    setShowNew(true);
    setMatricule(String(p.matricule));
    setNom(p.nom);
    setPrenom(p.prenom);
    setTel(p.tel);
    setSpecialite(p.specialite ?? "");
    setPassword("");
    setErr(null);
  }

  function startNew() {
    setEditing(null);
    setShowNew((v) => !v);
    setMatricule("");
    setNom("");
    setPrenom("");
    setTel("+216 ");
    setSpecialite("");
    setPassword("");
    setErr(null);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    if (editing) {
      const res = await updatePersonnelAction({
        matricule: editing.matricule,
        nom,
        prenom,
        tel,
        role: tab,
        specialite: tab === "TECHNICIEN" ? specialite : null,
        newPassword: password || undefined,
      });
      if (!res.ok) {
        setErr(res.error ?? "Erreur");
        return;
      }
      setEditing(null);
    } else {
      const res = await createPersonnelAction({
        matricule: Number(matricule),
        nom,
        prenom,
        tel,
        role: tab,
        specialite: tab === "TECHNICIEN" ? specialite : null,
        password,
      });
      if (!res.ok) {
        setErr(res.error ?? "Erreur");
        return;
      }
      setCreatedCreds({
        matricule: Number(matricule),
        nom,
        prenom,
        password,
        role: tab,
      });
    }
    setShowNew(false);
    setNom("");
    setPrenom("");
    await onRefresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              setTab("TECHNICIEN");
              setShowNew(false);
              setEditing(null);
            }}
            className={`rounded-[6px] border-[1.5px] border-[#14232B] px-4 py-2 text-sm font-semibold ${
              tab === "TECHNICIEN" ? "bg-[#0E5A6B] text-white" : "bg-[#FFFDF8]"
            }`}
          >
            Techniciens ({personnel.filter((p) => p.role === "TECHNICIEN").length})
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("RESPONSABLE");
              setShowNew(false);
              setEditing(null);
            }}
            className={`rounded-[6px] border-[1.5px] border-[#14232B] px-4 py-2 text-sm font-semibold ${
              tab === "RESPONSABLE" ? "bg-[#0E5A6B] text-white" : "bg-[#FFFDF8]"
            }`}
          >
            Responsables ({personnel.filter((p) => p.role === "RESPONSABLE").length})
          </button>
        </div>

        <button
          type="button"
          onClick={startNew}
          className="btn-sfax-primary inline-flex items-center gap-2 px-4 py-2.5 text-sm"
        >
          <Plus className="h-4 w-4" />
          Ajouter un {tab === "TECHNICIEN" ? "technicien" : "responsable"}
        </button>
      </div>

      {err && (
        <div className="rounded border border-[#C8553D] bg-[#C8553D]/12 p-3 text-sm text-[#9B3925]">
          {err}
        </div>
      )}

      {createdCreds && (
        <div className="card-sfax border-[#5E7B3A] bg-[#5E7B3A]/10 p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-semibold text-[#3D5223]">
                Compte {createdCreds.role} créé ! Remettez ces identifiants à{" "}
                {createdCreds.prenom} {createdCreds.nom} :
              </p>
              <p className="mt-2 font-mono-sfax text-base">
                Matricule : <strong>{createdCreds.matricule}</strong> · Mot de
                passe : <strong>{createdCreds.password}</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCreatedCreds(null)}
              className="btn-sfax-outline px-3 py-1 text-xs"
            >
              Fermer
            </button>
          </div>
        </div>
      )}

      {showNew && (
        <form
          onSubmit={handleSave}
          className="card-sfax grid items-end gap-4 p-5 md:grid-cols-3"
        >
          <div className="space-y-1">
            <label
              htmlFor="personnel-matricule"
              className="block text-xs font-semibold text-[#14232B]"
            >
              Matricule
            </label>
            <input
              id="personnel-matricule"
              type="number"
              placeholder="Matricule"
              value={matricule}
              disabled={Boolean(editing)}
              onChange={(e) => setMatricule(e.target.value)}
              required
              className="w-full rounded border border-[#14232B] bg-[#F6F1E7] px-3 py-2 font-mono-sfax text-sm disabled:opacity-60"
            />
          </div>
          <div className="space-y-1">
            <label
              htmlFor="personnel-nom"
              className="block text-xs font-semibold text-[#14232B]"
            >
              Nom
            </label>
            <input
              id="personnel-nom"
              type="text"
              placeholder="Nom"
              value={nom}
              onChange={(e) => setNom(e.target.value)}
              required
              className="w-full rounded border border-[#14232B] bg-[#F6F1E7] px-3 py-2 text-sm"
            />
          </div>
          <div className="space-y-1">
            <label
              htmlFor="personnel-prenom"
              className="block text-xs font-semibold text-[#14232B]"
            >
              Prénom
            </label>
            <input
              id="personnel-prenom"
              type="text"
              placeholder="Prénom"
              value={prenom}
              onChange={(e) => setPrenom(e.target.value)}
              required
              className="w-full rounded border border-[#14232B] bg-[#F6F1E7] px-3 py-2 text-sm"
            />
          </div>
          <div className="space-y-1">
            <label
              htmlFor="personnel-tel"
              className="block text-xs font-semibold text-[#14232B]"
            >
              Téléphone (+216 XX XXX XXX)
            </label>
            <input
              id="personnel-tel"
              type="text"
              value={tel}
              onChange={(e) => setTel(formatTunisianPhoneInput(e.target.value))}
              required
              className="w-full rounded border border-[#14232B] bg-[#F6F1E7] px-3 py-2 font-mono-sfax text-sm"
            />
          </div>
          {tab === "TECHNICIEN" && (
            <div className="space-y-1">
              <label
                htmlFor="personnel-specialite"
                className="block text-xs font-semibold text-[#14232B]"
              >
                Spécialité
              </label>
              <input
                id="personnel-specialite"
                type="text"
                placeholder="Spécialité"
                value={specialite}
                onChange={(e) => setSpecialite(e.target.value)}
                required
                className="w-full rounded border border-[#14232B] bg-[#F6F1E7] px-3 py-2 text-sm"
              />
            </div>
          )}
          <div className="space-y-1">
            <label
              htmlFor="personnel-password"
              className="block text-xs font-semibold text-[#14232B]"
            >
              {editing ? "Nouveau mot de passe (optionnel)" : "Mot de passe temporaire"}
            </label>
            <input
              id="personnel-password"
              type="text"
              placeholder={
                editing
                  ? "Nouveau mot de passe (laisser vide = inchangé)"
                  : "Mot de passe temporaire"
              }
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required={!editing}
              className="w-full rounded border border-[#14232B] bg-[#F6F1E7] px-3 py-2 font-mono-sfax text-sm"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              className="btn-sfax-primary flex-1 px-4 py-2 text-sm"
            >
              {editing ? "Enregistrer" : "Créer"}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowNew(false);
                setEditing(null);
              }}
              className="btn-sfax-outline px-3 py-2 text-sm"
            >
              Annuler
            </button>
          </div>
        </form>
      )}

      <div className="card-sfax-flat overflow-x-auto">
        {list.length === 0 ? (
          <p className="p-8 text-center text-base text-[#14232B]/70">
            {tab === "TECHNICIEN"
              ? "Aucun technicien enregistré pour le moment."
              : "Aucun responsable enregistré pour le moment."}
          </p>
        ) : (
        <table className="w-full text-left text-base">
          <thead className="border-b-[1.5px] border-[#14232B] bg-[#F6F1E7] font-mono-sfax text-xs uppercase">
            <tr>
              <th className="p-3.5">Matricule</th>
              <th className="p-3.5">Nom &amp; Prénom</th>
              <th className="p-3.5">Téléphone</th>
              {tab === "TECHNICIEN" && <th className="p-3.5">Spécialité</th>}
              <th className="p-3.5">Statut</th>
              <th className="p-3.5">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E3D9C6]">
            {list.map((p) => (
              <tr key={p.matricule}>
                <td className="p-3.5 font-mono-sfax font-bold">
                  #{p.matricule}
                </td>
                <td className="p-3.5 font-semibold">
                  {p.prenom} {p.nom}
                </td>
                <td className="p-3.5 font-mono-sfax text-sm">{p.tel}</td>
                {tab === "TECHNICIEN" && (
                  <td className="p-3.5">{p.specialite}</td>
                )}
                <td className="p-3.5 font-mono-sfax text-sm font-semibold">
                  {p.actif ? (
                    <span className="text-[#5E7B3A]">Actif</span>
                  ) : (
                    <span className="text-[#C8553D]">Désactivé</span>
                  )}
                </td>
                <td className="p-3.5">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(p)}
                      className="inline-flex items-center gap-1 rounded border border-[#14232B] bg-[#F6F1E7] px-2.5 py-1 text-xs font-semibold"
                    >
                      <Pencil className="h-3.5 w-3.5" /> Modifier
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const r = await togglePersonnelActifAction(
                          p.matricule,
                          !p.actif
                        );
                        if (!r.ok && r.error) setErr(r.error);
                        await onRefresh();
                      }}
                      className="btn-sfax-outline px-2.5 py-1 text-xs"
                    >
                      {p.actif ? "Désactiver" : "Réactiver"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(p)}
                      className="inline-flex items-center gap-1 rounded border border-[#C8553D] px-2.5 py-1 text-xs font-semibold text-[#9B3925]"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Supprimer
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        )}
      </div>

      <ConfirmModal
        open={Boolean(confirmDelete)}
        title="Supprimer le membre du personnel"
        objectName={
          confirmDelete
            ? `${confirmDelete.prenom} ${confirmDelete.nom} (#${confirmDelete.matricule})`
            : ""
        }
        description="Cette action supprimera définitivement ce compte s'il n'est lié à aucune mission ou réparation."
        onClose={() => setConfirmDelete(null)}
        onConfirm={async () => {
          if (!confirmDelete) return;
          const r = await deletePersonnelAction(confirmDelete.matricule);
          if (!r.ok && r.error) setErr(r.error);
          setConfirmDelete(null);
          await onRefresh();
        }}
      />
    </div>
  );
}
