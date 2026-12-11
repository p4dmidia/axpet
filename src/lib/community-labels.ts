export type CommunityTopic =
  | "donation"
  | "help_request"
  | "lost_found"
  | "announcement"
  | "looking_for"
  | "chat";

export const COMMUNITY_TOPICS: Record<
  CommunityTopic,
  { label: string; badgeClass: string; placeholder: string }
> = {
  donation: {
    label: "Doação / Adoção",
    badgeClass: "bg-[#22A861]/15 text-[#197A46]",
    placeholder: "Ex.: Filhote para adoção responsável ou doação de acessórios",
  },
  help_request: {
    label: "Pedido de Doação / Ajuda",
    badgeClass: "bg-[#FF7A00]/15 text-[#C85A00]",
    placeholder: "Ex.: Precisamos de ração ou lar temporário para resgatado",
  },
  lost_found: {
    label: "Achados e Perdidos",
    badgeClass: "bg-[#E5484D]/15 text-[#E5484D]",
    placeholder: "Ex.: Cachorro encontrado no bairro X com coleira azul",
  },
  announcement: {
    label: "Anúncio / Classificados",
    badgeClass: "bg-[#EFE6F7] text-[#5B1A7E]",
    placeholder: "Ex.: Feira de adoção neste sábado ou item pet disponível",
  },
  looking_for: {
    label: "Procura / Indicação",
    badgeClass: "bg-[#0EA5E9]/15 text-[#0369A1]",
    placeholder: "Ex.: Procuro adestrador ou indicação de hotel pet",
  },
  chat: {
    label: "Bate-papo & Dicas",
    badgeClass: "bg-[#FFB800]/20 text-[#9A6B00]",
    placeholder: "Ex.: Dica de adaptação para filhotes no primeiro mês",
  },
};

export const COMMUNITY_TOPIC_LIST: { id: CommunityTopic; label: string }[] = [
  { id: "donation", label: "Doação / Adoção" },
  { id: "help_request", label: "Pedido de Doação" },
  { id: "lost_found", label: "Achados e Perdidos" },
  { id: "announcement", label: "Anúncios" },
  { id: "looking_for", label: "Procura / Indicação" },
  { id: "chat", label: "Bate-papo & Dicas" },
];

export const DEFAULT_COMMUNITY_RULES = `1. Respeito acima de tudo: trate tutores, profissionais e empresas com educação.
2. Bem-estar animal em primeiro lugar: é proibido qualquer conteúdo de maus-tratos, venda irregular de animais ou incentivo a práticas perigosas.
3. Doações e pedidos de ajuda verdadeiros: informe cidade, situação real e canal de contato para facilitar o apoio.
4. Sem spam ou golpes: não publique correntes, links suspeitos ou anúncios repetitivos.
5. Saúde do pet: dicas da comunidade não substituem consulta veterinária presencial.
6. Moderação ativa: publicações fora das regras podem ser ocultadas ou removidas pela equipe AXPET.`;
