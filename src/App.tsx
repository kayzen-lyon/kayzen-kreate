import type { ComponentType } from "react";
import { Layout } from "@/components/Layout";
import { I18nProvider } from "@/i18n";
import { splitPath } from "@/i18n/locales";
import { Gallery } from "@/pages/Gallery";
import { Home } from "@/pages/Home";
import { Accessibilite, Confidentialite, MentionsLegales } from "@/pages/Legal";
import { Api, Comparatif, Faq, Formats, Methode, NotFound, OpenSource } from "@/pages/Pages";

export const VIEWS: Record<string, ComponentType> = {
  "/": Home,
  "/formats": Formats,
  "/methode": Methode,
  "/api": Api,
  "/comparatif": Comparatif,
  "/faq": Faq,
  "/open-source": OpenSource,
  "/galerie": Gallery,
};
/** Textes légaux : en français seulement, la version qui fait foi. */
export const LEGAL_VIEWS: Record<string, ComponentType> = {
  "/mentions-legales": MentionsLegales,
  "/confidentialite": Confidentialite,
  "/accessibilite": Accessibilite,
};

/** `pathname` est fourni au prérendu ; dans le navigateur, on lit l'adresse. */
export const App = ({ pathname }: { pathname?: string }) => {
  const { locale, page } = splitPath(pathname ?? window.location.pathname);
  const View = VIEWS[page] ?? (locale.code === "fr" ? LEGAL_VIEWS[page] : undefined) ?? NotFound;
  return (
    <I18nProvider locale={locale} page={page}>
      <Layout>
        <View />
      </Layout>
    </I18nProvider>
  );
};
