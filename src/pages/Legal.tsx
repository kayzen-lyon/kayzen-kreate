/**
 * Pages légales, rédigées d'après les modèles du skill eu-web-compliance
 * (legal-notice-fr, bloc « entrepreneur individuel », et privacy-policy).
 * Les faits viennent de src/lib/site.ts.
 */
import type { ReactNode } from "react";
import { KzEyebrow } from "@/components/kz";
import { EDITOR, HOST, REGISTRAR, REPO_URL, SITE_URL } from "@/lib/site";

const UPDATED = "15 décembre 2026";

const Page = ({ title, updated = UPDATED, children }: { title: string; updated?: string; children: ReactNode }) => (
  <section className="kz-surface-base py-[var(--section-y)]" aria-labelledby="legal-title">
    <div className="kz-container max-w-[820px] grid gap-8">
      <KzEyebrow>Informations</KzEyebrow>
      <h1 id="legal-title" className="font-kz-display text-kz-display">
        {title}
      </h1>
      <div className="prose max-w-none">
        <p>Dernière mise à jour : {updated}</p>
        {children}
      </div>
    </div>
  </section>
);

export const Accessibilite = () => (
  <Page title="Déclaration d’accessibilité" updated="24 décembre 2026">
    <h2>Engagement</h2>
    <p>KAYZEN souhaite que Kreate soit utilisable par toutes les personnes, y compris celles qui naviguent au clavier, avec un lecteur d’écran ou en agrandissant le texte. Cette déclaration est publiée par bonne pratique.</p>
    <h2>État de conformité</h2>
    <p>Kreate n’a pas encore fait l’objet d’un audit complet selon le RGAA 4.1.2. Aucun taux de conformité ne peut donc être annoncé à ce jour.</p>
    <h2>Contrôles et réglages</h2>
    <p>La page d’accueil est contrôlée automatiquement avec Konforme, l’outil d’audit de KAYZEN. Un contrôle automatique ne couvre qu’une partie des critères : il ne remplace pas un audit humain.</p>
    <p>Un panneau de réglages permet d’adapter l’affichage, par exemple la taille du texte et le contraste.</p>
    <h2>Signaler un obstacle</h2>
    <p>Un contenu ou une fonction vous est inaccessible ? Écrivez-nous en indiquant la page et la difficulté rencontrée. Nous vous répondrons et chercherons une solution ou un autre moyen d’accès.</p>
    <p>Adresse électronique : <a href="mailto:contact@kayzen-lyon.fr">contact@kayzen-lyon.fr</a>.</p>
    <h2>Voies de recours</h2>
    <p>Si notre réponse ne vous convient pas, vous pouvez saisir le Défenseur des droits, en ligne ou par courrier : Défenseur des droits, Libre réponse 71120, 75342 Paris CEDEX 07.</p>
    <p><a href="https://formulaire.defenseurdesdroits.fr/">Formulaire en ligne du Défenseur des droits</a>.</p>
  </Page>
);

export const MentionsLegales = () => (
  <Page title="Mentions légales">
    <h2>Éditeur du site</h2>
    <p>
      Le site {new URL(SITE_URL).host} est édité par {EDITOR.director}, entrepreneur individuel exerçant sous le nom commercial {EDITOR.name}, {EDITOR.registeredOffice}, téléphone :{" "}
      <a href={EDITOR.phoneHref}>{EDITOR.phone}</a>, adresse électronique : <a href={`mailto:${EDITOR.email}`}>{EDITOR.email}</a>.
    </p>
    <ul>
      <li>Forme juridique : {EDITOR.legalForm}</li>
      <li>Siège social : {EDITOR.registeredOffice}</li>
      <li>Locaux : {EDITOR.premises}</li>
      <li>SIRET : {EDITOR.siret} · SIREN : {EDITOR.siren}</li>
      <li>Code APE : {EDITOR.ape}</li>
      <li>{EDITOR.vat}</li>
    </ul>
    <h2>Directeur de la publication</h2>
    <p>{EDITOR.director}</p>
    <h2>Hébergeur</h2>
    <p>
      Le site est hébergé par {HOST.name}, {HOST.address}, téléphone : {HOST.phone}.
    </p>
    <p>
      Le nom de domaine et sa zone DNS sont gérés par {REGISTRAR.name}, {REGISTRAR.address}, téléphone : {REGISTRAR.phone} (<a href={REGISTRAR.website}>ionos.fr</a>).
    </p>
    <h2>Données personnelles</h2>
    <p>
      Le traitement des données personnelles est décrit dans la <a href="/confidentialite">politique de confidentialité</a>.
    </p>
    <h2>Propriété intellectuelle et licence</h2>
    <p>
      Le code de cet outil est publié sous licence MIT : <a href={REPO_URL}>{REPO_URL}</a>. Le nom et le logo Kayzen ne sont pas couverts par cette licence. Les polices Outfit, Plus Jakarta Sans, JetBrains Mono et Atkinson Hyperlegible sont distribuées sous licence SIL Open Font License.
    </p>
    <p>Les fichiers générés décrivent le style de sites tiers. Ils ne donnent aucun droit sur les marques, logos ou contenus de ces sites.</p>
    <h2>Nous contacter</h2>
    <p>
      <a href={`mailto:${EDITOR.email}`}>{EDITOR.email}</a>
    </p>
  </Page>
);

export const Confidentialite = () => (
  <Page title="Politique de confidentialité">
    <h2>Responsable du traitement</h2>
    <p>
      {EDITOR.director}, entrepreneur individuel ({EDITOR.name}), {EDITOR.registeredOffice}. Contact : <a href={`mailto:${EDITOR.email}`}>{EDITOR.email}</a>.
    </p>
    <h2>Ce que le site ne fait pas</h2>
    <p>Pas de compte, pas de cookie, pas de mesure d'audience, pas de publicité, pas de script ni de police chargés depuis un autre domaine.</p>
    <h2>Données traitées</h2>
    <table>
      <thead>
        <tr>
          <th scope="col">Donnée</th>
          <th scope="col">Finalité</th>
          <th scope="col">Base légale</th>
          <th scope="col">Durée</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Adresse du site soumise et résultat de l'analyse</td>
          <td>Produire le fichier, éviter de relancer un navigateur pour la même page</td>
          <td>Exécution du service que vous demandez (article 6.1.b du RGPD)</td>
          <td>7 jours en cache</td>
        </tr>
        <tr>
          <td>Adresse IP</td>
          <td>Limiter le nombre d'analyses par minute et protéger le service</td>
          <td>Intérêt légitime de l'éditeur : protéger le service contre les abus (article 6.1.f du RGPD)</td>
          <td>Non enregistrée par l'éditeur. L'hébergeur (Cloudflare) la traite pour acheminer et protéger le trafic, pour la durée fixée par sa <a href="https://www.cloudflare.com/privacypolicy/">politique de confidentialité</a></td>
        </tr>
        <tr>
          <td>Réglages d'accessibilité (taille du texte, contraste, police, animations, noir pur OLED)</td>
          <td>Appliquer les réglages choisis, à votre demande</td>
          <td>Stockage strictement nécessaire au service demandé</td>
          <td>Dans votre navigateur, jusqu'à ce que vous l'effaciez ou cliquiez sur « Rétablir les réglages »</td>
        </tr>
        <tr>
          <td>Historique des analyses (adresse, date, couleurs, polices mesurées)</td>
          <td>Revoir et comparer vos analyses, quand vous cliquez « Garder sur cet appareil »</td>
          <td>Stockage strictement nécessaire au service demandé</td>
          <td>Dans votre navigateur, douze analyses au plus, jusqu'à ce que vous cliquiez « Effacer l'historique »</td>
        </tr>
        <tr>
          <td>Choix du thème clair ou sombre</td>
          <td>Afficher le thème choisi, à votre demande</td>
          <td>Stockage strictement nécessaire au service demandé</td>
          <td>Dans votre navigateur, jusqu'à ce que vous l'effaciez</td>
        </tr>
      </tbody>
    </table>
    <h2>Destinataires et transferts</h2>
    <p>
      L'hébergement, le cache et le navigateur d'analyse sont fournis par {HOST.name}, établie aux États-Unis. Garanties encadrant le transfert : {HOST.transferSafeguards}.
    </p>
    <h2>Vos droits</h2>
    <p>
      Vous pouvez demander l'accès à vos données, leur rectification, leur effacement, la limitation du traitement ou vous y opposer, en écrivant à <a href={`mailto:${EDITOR.email}`}>{EDITOR.email}</a>. Vous pouvez aussi introduire une réclamation auprès de la CNIL (
      <a href="https://www.cnil.fr">www.cnil.fr</a>).
    </p>
  </Page>
);
