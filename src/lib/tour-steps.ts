export type TourRole = "tutor" | "provider" | "company" | "admin";

export interface TourStep {
  title: string;
  shortLabel: string;
  href: string;
  whatIs: string;
  purpose: string;
  howTo: string[];
  example: string;
}

export interface TourDefinition {
  label: string;
  welcomeSubtitle: string;
  steps: TourStep[];
}

export const TOURS: Record<TourRole, TourDefinition> = {
  tutor: {
    label: "Tour do Tutor",
    welcomeSubtitle:
      "Vou te levar por todas as telas da AXPET explicando para que serve cada uma, como preencher e com exemplos práticos. Você pode pausar a qualquer momento para fazer uma tarefa e retomar exatamente de onde parou!",
    steps: [
      {
        title: "1. Início (Home)",
        shortLabel: "Início",
        href: "/",
        whatIs:
          "É a vitrine principal da AXPET com Stories, banners, destaques patrocinados e atalhos rápidos.",
        purpose:
          "Encontrar em segundos o que seu pet precisa: serviços próximos, loja, rede social, comunidade e alertas.",
        howTo: [
          "Toque nos círculos do topo para ver Stories de pets e petshops.",
          "Use a barra de busca no topo para pesquisar serviços, produtos ou perfis.",
          "Clique nos cards de atalho para ir direto à área desejada.",
        ],
        example:
          'Digite "banho e tosa" ou "ração" na barra do topo para filtrar resultados imediatamente.',
      },
      {
        title: "2. Meu Perfil e Endereço",
        shortLabel: "Meu Perfil",
        href: "/perfil",
        whatIs:
          "Sua central de dados pessoais, foto de perfil, telefone e endereço principal.",
        purpose:
          "Permitir que a AXPET calcule a distância até profissionais próximos e o frete correto das suas compras.",
        howTo: [
          "Preencha nome completo, WhatsApp/telefone e foto de perfil.",
          "Informe seu CEP e endereço completo para recomendações por proximidade.",
          "Clique em Salvar alterações sempre que atualizar algum dado.",
        ],
        example:
          "CEP 01310-100, Av. Paulista, 1000 — com isso a busca já mostra quem está a menos de 5 km de você.",
      },
      {
        title: "3. Meus Pets, Co-tutores e Carteirinha",
        shortLabel: "Meus Pets",
        href: "/perfil/pets",
        whatIs:
          "A lista de todos os seus animais com acesso à ficha médica (carteirinha) e co-tutores.",
        purpose:
          "Manter vacinas, vermífugos, exames e alergias organizados para qualquer veterinário ou tosador consultar.",
        howTo: [
          'Clique em "Cadastrar novo pet", informe nome, espécie, raça e data de nascimento (obrigatória).',
          'Em "Carteirinha", registre vacinas, vermífugos, remédios e anexe exames em PDF ou foto.',
          'Em "Editar / Co-tutores", digite o e-mail de seu cônjuge ou familiar para dividir a gestão do pet.',
        ],
        example:
          'Pet: Thor (Cão, Golden, nasc. 12/03/2022). Observação: "Alérgico a frango; toma vermífugo a cada 90 dias."',
      },
      {
        title: "4. Buscar Serviços e Mapa",
        shortLabel: "Serviços",
        href: "/servicos",
        whatIs:
          "O buscador de veterinários, banho e tosa, creches, hotéis e passeadores cadastrados.",
        purpose:
          "Comparar avaliações, preços, atendimento em domicílio e distância em km antes de agendar.",
        howTo: [
          "Escolha a categoria (ex.: Banho e Tosa, Veterinário) ou digite o nome na busca.",
          "Ative sua localização para ordenar do mais próximo ao mais distante.",
          "Clique no profissional para ver serviços, horários disponíveis e agendar.",
        ],
        example:
          'Filtre por "Veterinário" + "Atende em domicílio" para achar um profissional que vá até sua casa.',
      },
      {
        title: "5. Minha Agenda",
        shortLabel: "Agenda",
        href: "/agenda",
        whatIs:
          "O painel com todos os seus agendamentos futuros, confirmados e concluídos.",
        purpose:
          "Acompanhar o status do atendimento, cancelar dentro do prazo se precisar e avaliar o profissional depois.",
        howTo: [
          "Confira data, horário, pet selecionado e endereço do atendimento.",
          "Use o botão de cancelar caso tenha imprevisto (respeitando o prazo gratuito).",
          "Após o serviço concluído, clique em Avaliar para deixar sua nota e comentário.",
        ],
        example:
          "Agendamento de Banho e Tosa sábado às 10h — status muda de Pendente para Confirmado quando o petshop aceita.",
      },
      {
        title: "6. Loja Pet e Black Pet",
        shortLabel: "Loja Pet",
        href: "/loja",
        whatIs:
          "O marketplace com rações, petiscos, medicamentos e acessórios vendidos por lojas parceiras.",
        purpose:
          "Comprar com praticidade, escolher entrega (frete próprio, frete grátis ou Uber/99) e aproveitar ofertas Black Pet.",
        howTo: [
          "Filtre por categoria ou pesquise pelo nome do produto.",
          "Abra o produto para escolher compra avulsa ou assinatura recorrente com desconto.",
          'Adicione ao carrinho e finalize pelo ícone da sacola no topo. Confira ofertas relâmpago em "Black Pet".',
        ],
        example:
          "Ração Super Premium 15 kg: adicione ao carrinho e veja se a loja oferece frete grátis acima de R$ 150,00.",
      },
      {
        title: "7. Meus Pedidos",
        shortLabel: "Pedidos",
        href: "/pedidos",
        whatIs:
          "O histórico completo de todas as compras feitas na Loja Pet.",
        purpose:
          "Acompanhar confirmação de pagamento, separação, envio/entrega e avaliar os produtos recebidos.",
        howTo: [
          "Clique no pedido para ver os itens comprados, frete escolhido e status atual.",
          "Se o pagamento estiver pendente, use o link de pagamento para concluir.",
          "Quando entregue, deixe sua avaliação para ajudar outros tutores.",
        ],
        example:
          "Pedido #AX-1024 — Pago via Pix — Entrega rápida Uber/99 — Status: Em separação.",
      },
      {
        title: "8. Minhas Assinaturas Recorrentes",
        shortLabel: "Assinaturas",
        href: "/assinaturas",
        whatIs:
          "A área onde ficam os produtos que você assinou para receber automaticamente.",
        purpose:
          "Nunca deixar faltar ração, areia ou tapete higiênico, economizando com desconto de recorrência.",
        howTo: [
          "Veja a frequência escolhida (15, 30, 45 ou 60 dias) e a data da próxima cobrança.",
          "Pause a assinatura se ainda tiver estoque em casa.",
          "Reative ou cancele a qualquer momento sem burocracia.",
        ],
        example:
          "Ração 15 kg a cada 30 dias com 10% OFF — pausou porque viajou? Basta clicar em Pausar e retomar depois.",
      },
      {
        title: "9. Minha Carteira e Clube AXPet",
        shortLabel: "Carteira",
        href: "/carteira",
        whatIs:
          "Sua carteira de fidelidade com Cashback, Pontos acumulados por loja e assinatura do Clube AXPet.",
        purpose:
          "Usar seu saldo como desconto no carrinho e liberar benefícios extras do Clube de Descontos.",
        howTo: [
          "Confira seu saldo de Cashback (em reais) e Pontos disponíveis em cada petshop.",
          "No carrinho de compras, ative a opção de abater seu saldo no pagamento.",
          "Se quiser descontos exclusivos em lojas participantes, assine o Clube AXPet aqui.",
        ],
        example:
          "Você acumulou R$ 18,50 de cashback no Petshop Amigo Fiel — na próxima compra ele entra como desconto direto.",
      },
      {
        title: "10. Rede Social Pet (Feed, Reels e Postar)",
        shortLabel: "Rede Social",
        href: "/feed",
        whatIs:
          "A rede social da AXPET com aba Para seu Pet (recomendações personalizadas), aba Seguindo, Reels e Stories.",
        purpose:
          "Compartilhar momentos do seu pet, seguir perfis parecidos e descobrir dicas e novidades.",
        howTo: [
          'Use a aba "Para seu Pet" para descobrir conteúdos recomendados conforme seus interesses.',
          'Use a aba "Seguindo" para ver apenas quem você segue.',
          'Toque no botão "+" (Postar) para publicar Foto, Reel ou Story direto da galeria do celular.',
        ],
        example:
          'Curta e comente vídeos de Golden Retriever — a aba "Para seu Pet" passa a mostrar mais conteúdo desse perfil.',
      },
      {
        title: "11. Comunidade Pet e Eventos",
        shortLabel: "Comunidade",
        href: "/comunidade",
        whatIs:
          "Um espaço colaborativo para tutores e empresas trocarem informações, doações, achados e perdidos e eventos.",
        purpose:
          "Aproximar a comunidade local, apoiar causas animais e garantir ingressos em QR Code para Eventos Pet.",
        howTo: [
          'Clique em "Participar da comunidade" e concorde com as regras de boa conduta.',
          "Publique doações, pedidos de ajuda ou comunicados (sempre seguindo as regras).",
          'Acesse "Eventos Pet" para ver feiras e encontros e emitir seus ingressos em QR Code (/ingressos).',
        ],
        example:
          'Post na comunidade: "Doação de 2 sacos fechados de ração filhote na Zona Sul — chamar nos comentários."',
      },
      {
        title: "12. Central de Ajuda e Fale Conosco",
        shortLabel: "Ajuda",
        href: "/ajuda",
        whatIs:
          "A biblioteca de perguntas frequentes e o canal direto de atendimento com a equipe AXPET.",
        purpose:
          "Tirar dúvidas rapidamente, enviar sugestões de melhoria ou abrir um chamado de suporte.",
        howTo: [
          "Pesquise sua dúvida na barra de busca ou navegue por categoria.",
          'Se precisar falar com a equipe, clique em "Fale Conosco" (/contato) e envie sua mensagem.',
          "Você também pode chamar o Caramelo IA no canto inferior direito a qualquer hora!",
        ],
        example:
          'Assunto: "Sugestão" — "Seria ótimo ter filtro de hotéis pet que aceitam gatos."',
      },
    ],
  },

  provider: {
    label: "Tour do Profissional",
    welcomeSubtitle:
      "Vou te guiar por todas as telas do seu Painel Profissional explicando como preencher cada campo com exemplos reais. Pause sempre que quiser já deixar sua conta configurada!",
    steps: [
      {
        title: "1. Resumo do Painel",
        shortLabel: "Resumo",
        href: "/painel",
        whatIs:
          "Sua visão geral com agendamentos do dia, solicitações pendentes e resumo financeiro.",
        purpose:
          "Saber em 10 segundos o que precisa de atenção hoje sem precisar abrir várias abas.",
        howTo: [
          "Confira os cards numéricos de agendamentos pendentes e confirmados.",
          'Use o botão "Ver página pública" para enxergar seu perfil exatamente como o cliente vê.',
          "Clique nas abas superiores para navegar entre Serviços, Horários, Agenda e Financeiro.",
        ],
        example:
          'Se aparecer "2 agendamentos pendentes", clique direto em Agenda para confirmar os horários.',
      },
      {
        title: "2. Minha Página Pública",
        shortLabel: "Minha Página",
        href: "/painel/perfil",
        whatIs:
          "A tela onde você monta sua vitrine profissional: nome, bio, foto, capa, endereço e fidelidade.",
        purpose:
          "Passar confiança para os tutores e aparecer nas buscas por proximidade da sua cidade/bairro.",
        howTo: [
          "Envie uma foto profissional (ou logo) nítida e uma imagem de capa.",
          "Escreva uma descrição clara dizendo sua especialidade, experiência e diferenciais.",
          "Preencha seu endereço/CEP corretamente e marque se atende em domicílio.",
        ],
        example:
          'Descrição: "Veterinária clínica geral com 8 anos de experiência. Atendimento domiciliar para cães e gatos em Campinas."',
      },
      {
        title: "3. Cadastro de Serviços",
        shortLabel: "Serviços",
        href: "/painel/servicos",
        whatIs:
          "O catálogo de todos os serviços que os clientes podem agendar com você.",
        purpose:
          "Permitir agendamento online com preço transparente e duração certa para não dar choque de horário.",
        howTo: [
          'Clique em "+ Cadastrar serviço" para abrir o formulário recolhido.',
          "Preencha nome do serviço, categoria, preço (R$), duração em minutos e descrição.",
          "Use o filtro interno no topo da lista para localizar serviços rapidamente quando tiver vários.",
        ],
        example:
          'Nome: "Consulta Veterinária Domiciliar" | Preço: R$ 160,00 | Duração: 60 min | Atende em domicílio: Sim.',
      },
      {
        title: "4. Horários de Atendimento e Almoço",
        shortLabel: "Horários",
        href: "/painel/horarios",
        whatIs:
          "A grade semanal de dias e horários em que sua agenda fica aberta para clientes.",
        purpose:
          "Evitar agendamentos fora do expediente, na hora do almoço ou em dias de folga/feriado.",
        howTo: [
          "Ative os dias da semana em que você trabalha e defina início e fim.",
          'Marque a caixinha "Fecha para almoço" para liberar os 4 campos (manhã e tarde).',
          "Use a seção de bloqueios/folgas para fechar datas específicas (feriados ou férias).",
        ],
        example:
          "Seg a Sex: 08:00 às 12:00 e 13:30 às 18:00 (com almoço marcado). Sábado: 08:00 às 13:00.",
      },
      {
        title: "5. Agenda e Prontuário do Pet",
        shortLabel: "Agenda",
        href: "/painel/agenda",
        whatIs:
          "Sua lista de clientes agendados com acesso aos alertas de saúde e ficha do pet.",
        purpose:
          "Confirmar, concluir ou cancelar horários e registrar procedimentos/remédios direto na carteirinha do pet.",
        howTo: [
          "Confirme os novos pedidos de agendamento assim que chegarem.",
          "Antes do atendimento, confira as observações do pet (alergias, comportamento, vacinas).",
          "Após atender, marque como Concluído e adicione medicamentos ou procedimentos no prontuário.",
        ],
        example:
          'Registro no prontuário: "Aplicada vacina V10 (lote 45B) — reforço recomendado em 12 meses."',
      },
      {
        title: "6. Anúncios e Destaques por Créditos",
        shortLabel: "Anúncios",
        href: "/painel/anuncios",
        whatIs:
          "O painel de impulsionamento para aparecer na Home, no topo da Busca e no Feed da rede social.",
        purpose:
          "Atrair mais clientes da sua região pagando por dia de exposição (ou grátis quando o Admin liberar).",
        howTo: [
          "Adquira um pacote de créditos (ou aproveite espaços com 0 créditos/dia).",
          "Escolha o espaço (ex.: Topo da Busca ou Feed Nativo), duração em dias, frase de chamada, cidade e espécie.",
          "Acompanhe Visualizações, Cliques e CTR (%) e use Pausar/Retomar quando quiser.",
        ],
        example:
          'Campanha no Feed Nativo | Frase: "1ª consulta domiciliar com 15% OFF!" | Cidade: São Paulo | Espécie: Cães.',
      },
      {
        title: "7. Financeiro e Repasses",
        shortLabel: "Financeiro",
        href: "/painel/financeiro",
        whatIs:
          "O extrato transparente dos seus atendimentos pagos pela plataforma.",
        purpose:
          "Conferir valor bruto, taxa da AXPET e valor líquido disponível para repasse.",
        howTo: [
          "Filtre ou acompanhe cada lançamento vinculado aos atendimentos concluídos.",
          "Confira o total líquido acumulado e o histórico de repasses.",
          "Mantenha seus dados bancários/Pix corretos para receber sem atrasos.",
        ],
        example:
          "Serviço de R$ 150,00 — taxa da plataforma descontada automaticamente — valor líquido exibido na linha.",
      },
      {
        title: "8. Publicar na Rede Social",
        shortLabel: "Postar",
        href: "/postar",
        whatIs:
          "O estúdio estilo Instagram para publicar Fotos, Reels (vídeos curtos) e Stories do seu trabalho.",
        purpose:
          "Mostrar resultados reais (antes/depois de tosa, dicas veterinárias) e conquistar seguidores que viram clientes.",
        howTo: [
          "Escolha entre Publicação (Foto/Vídeo), Reel ou Story.",
          "Selecione o arquivo da galeria (vídeos MP4/MOV/WebM até 50 MB).",
          "Escreva uma legenda atrativa com dicas ou chamada para agendar e publique.",
        ],
        example:
          'Reel de 20s mostrando o antes e depois de uma tosa bebê: "Agenda aberta para sábado! Link no nosso perfil."',
      },
      {
        title: "9. Central de Ajuda e Suporte",
        shortLabel: "Ajuda",
        href: "/ajuda",
        whatIs:
          "A base de tutoriais e o canal de suporte direto com a administração da AXPET.",
        purpose:
          "Resolver dúvidas operacionais ou enviar sugestões de novas ferramentas para o seu dia a dia.",
        howTo: [
          "Consulte os artigos filtrados para Profissionais.",
          'Precisa de atendimento humano? Clique em "Fale Conosco" (/contato).',
          "Você pode refazer este tour a qualquer momento pelo ícone de Suporte no topo!",
        ],
        example:
          'Dúvida: "Como configurar intervalo de almoço diferente na sexta-feira?" — consulte aqui ou abra chamado.',
      },
    ],
  },

  company: {
    label: "Tour da Empresa / Petshop",
    welcomeSubtitle:
      "Vou te guiar por todas as 11 telas do Painel da sua Empresa/Petshop, mostrando para que serve cada recurso, como preencher e com exemplos práticos. Pause quando quiser configurar algo!",
    steps: [
      {
        title: "1. Resumo do Painel da Empresa",
        shortLabel: "Resumo",
        href: "/painel",
        whatIs:
          "O painel central com métricas rápidas de serviços agendados, pedidos da loja e faturamento.",
        purpose:
          "Dar visão imediata do movimento da empresa logo ao fazer login.",
        howTo: [
          "Verifique alertas de novos pedidos na loja e agendamentos pendentes.",
          'Clique em "Ver página pública" para conferir a vitrine da sua empresa.',
          "Navegue pelas abas do topo para gerenciar equipe, loja, horários e financeiro.",
        ],
        example:
          "Logo de manhã, confira quantos banhos estão marcados e se entrou algum pedido de ração para entrega rápida.",
      },
      {
        title: "2. Minha Página, Frete e Fidelidade",
        shortLabel: "Minha Página",
        href: "/painel/perfil",
        whatIs:
          "A configuração completa da identidade da loja, regras de entrega e programas de fidelidade.",
        purpose:
          "Aumentar conversão oferecendo frete próprio, frete grátis, entrega rápida Uber/99 e Cashback/Pontos.",
        howTo: [
          "Adicione logo, capa, descrição da empresa e endereço completo (usado no mapa).",
          "Configure valor do frete próprio, valor mínimo para frete grátis e se aceita Uber/99.",
          "Ative Cashback, Pontos ou participação no Clube AXPet para fidelizar clientes.",
        ],
        example:
          "Frete próprio: R$ 12,00 | Frete grátis acima de R$ 150,00 | Entrega Uber/99: Ativada | Cashback: 3%.",
      },
      {
        title: "3. Serviços da Empresa",
        shortLabel: "Serviços",
        href: "/painel/servicos",
        whatIs:
          "A lista de todos os serviços oferecidos pela clínica, petshop ou hotel.",
        purpose:
          "Permitir que tutores agendem online com clareza de preço, porte e duração.",
        howTo: [
          'Clique em "+ Cadastrar serviço" para abrir o formulário.',
          "Cadastre variações por porte (P, M, G) se os preços e tempos mudarem.",
          "Use a barra de filtro interna para achar e editar serviços rapidamente.",
        ],
        example:
          'Serviço: "Banho e Tosa Higiênica — Porte Médio" | Preço: R$ 79,90 | Duração: 60 min.',
      },
      {
        title: "4. Equipe (Agendas Independentes)",
        shortLabel: "Equipe",
        href: "/painel/equipe",
        whatIs:
          "O cadastro dos funcionários (veterinários, tosadores, banhistas) que atendem na sua empresa.",
        purpose:
          "Permitir vários atendimentos no mesmo horário, cada um na agenda do profissional certo.",
        howTo: [
          "Adicione o nome, função/especialidade e foto de cada membro da equipe.",
          "Mantenha ativos apenas os colaboradores disponíveis para agendamento.",
          "Na hora de agendar, o cliente poderá escolher com quem prefere ser atendido.",
        ],
        example:
          'Dra. Camila (Veterinária Clínica), Lucas (Tosador Sênior) e Ana (Banhista).',
      },
      {
        title: "5. Horários de Funcionamento e Almoço",
        shortLabel: "Horários",
        href: "/painel/horarios",
        whatIs:
          "Os dias e turnos em que sua loja/clínica aceita agendamentos.",
        purpose:
          "Garantir que ninguém agende fora do expediente ou no intervalo de almoço.",
        howTo: [
          "Marque os dias abertos e preencha abertura e fechamento.",
          'Se fecha para almoço, marque "Fecha para almoço" para configurar manhã e tarde separados.',
          "Cadastre feriados municipais ou folgas nos bloqueios de data.",
        ],
        example:
          "Seg a Sex: 08:30–12:00 e 13:30–18:30 | Sábado: 08:30–14:00 (sem intervalo de almoço).",
      },
      {
        title: "6. Produtos, Assinaturas e Black Pet",
        shortLabel: "Produtos",
        href: "/painel/produtos",
        whatIs:
          "O estoque da sua loja virtual dentro do marketplace AXPET.",
        purpose:
          "Vender produtos avulsos, liberar compra recorrente (assinatura) e criar ofertas relâmpago Black Pet.",
        howTo: [
          'Clique em "+ Cadastrar produto", informe nome, categoria, preço, preço promocional, estoque e foto.',
          "Ative a opção de Assinatura Recorrente para itens de compra mensal (ração, areia, tapete).",
          "Use o filtro interno para buscar produtos por nome ou categoria e atualizar estoque.",
        ],
        example:
          'Produto: "Ração Premier Cães Adultos 15kg" | Preço: R$ 219,90 | Promo: R$ 199,90 | Estoque: 12 | Assinatura: 10% OFF.',
      },
      {
        title: "7. Agenda de Atendimentos",
        shortLabel: "Agenda",
        href: "/painel/agenda",
        whatIs:
          "O controle diário de todos os clientes agendados na sua empresa.",
        purpose:
          "Organizar a recepção, consultar alertas de saúde dos pets e atualizar o prontuário pós-atendimento.",
        howTo: [
          "Confirme novos agendamentos e acompanhe por status.",
          "Verifique qual pet e qual membro da equipe estão vinculados.",
          "Ao finalizar, marque como Concluído e registre procedimentos/remédios na ficha do pet.",
        ],
        example:
          'Atendimento concluído: "Tosa higiênica + corte de unhas — pet comportado, sem intercorrências."',
      },
      {
        title: "8. Pedidos da Loja",
        shortLabel: "Pedidos",
        href: "/painel/pedidos",
        whatIs:
          "A fila de vendas realizadas na sua loja virtual AXPET.",
        purpose:
          "Separar os produtos, conferir a modalidade de entrega escolhida e avisar o cliente do andamento.",
        howTo: [
          "Abra cada pedido pago para conferir itens, quantidades e endereço de entrega.",
          "Veja se o cliente escolheu Frete Próprio, Retirada ou Entrega Rápida Uber/99.",
          "Atualize o status (Preparando → Saiu para entrega → Entregue) para notificar o tutor.",
        ],
        example:
          "Pedido pago via Pix: 1x Ração 15kg + 2x Petiscos — Entrega Uber/99 — mude para Saiu para entrega ao despachar.",
      },
      {
        title: "9. Anúncios, Segmentação e Métricas",
        shortLabel: "Anúncios",
        href: "/painel/anuncios",
        whatIs:
          "O gerenciador de campanhas patrocinadas na Home, Busca, Loja e Feed Social.",
        purpose:
          "Destacar sua marca para tutores da sua cidade e espécie-alvo, medindo visualizações, cliques e CTR.",
        howTo: [
          "Compre créditos ou aproveite espaços promocionais com 0 créditos/dia.",
          "Escolha o espaço, dias de exibição, frase de chamada, cidade alvo e espécie.",
          "Acompanhe os resultados em tempo real e pause ou retome campanhas quando precisar.",
        ],
        example:
          'Espaço: Destaque na Loja Pet | Frase: "Frete grátis hoje em compras acima de R$ 120!" | Cidade: Curitiba.',
      },
      {
        title: "10. Financeiro e Repasses",
        shortLabel: "Financeiro",
        href: "/painel/financeiro",
        whatIs:
          "O resumo financeiro consolidado de serviços agendados e vendas da loja.",
        purpose:
          "Controlar faturamento bruto, taxas da plataforma, descontos de fidelidade e repasse líquido.",
        howTo: [
          "Confira os valores de cada venda e atendimento liquidado.",
          "Acompanhe o saldo previsto para repasse e o histórico já transferido.",
          "Use esses dados junto com seus relatórios internos para conciliação.",
        ],
        example:
          "Venda de R$ 200,00 com cupom/cashback — o painel mostra exatamente o valor líquido a receber.",
      },
      {
        title: "11. Rede Social da Empresa",
        shortLabel: "Postar",
        href: "/postar",
        whatIs:
          "O criador de conteúdo (Fotos, Reels e Stories) vinculado ao perfil oficial da sua empresa.",
        purpose:
          "Construir audiência local, divulgar promoções e aparecer organicamente no Feed Para seu Pet.",
        howTo: [
          "Selecione Foto/Vídeo, Reel ou Story e escolha o arquivo da galeria.",
          "Capriche na legenda mencionando produtos, serviços ou promoções da semana.",
          "Publique com frequência para aparecer nos Stories da Home e ganhar seguidores.",
        ],
        example:
          'Story de oferta: "Chegou reposição de antipulgas! Peça agora pela nossa Loja AXPET com entrega rápida."',
      },
    ],
  },

  admin: {
    label: "Tour do Administrador",
    welcomeSubtitle:
      "Vou te levar por todas as 15 abas do Painel Administrativo da AXPET, explicando o que cada tela faz, como operar e com exemplos práticos. Pause quando quiser ajustar alguma configuração!",
    steps: [
      {
        title: "1. Visão Geral",
        shortLabel: "Visão Geral",
        href: "/admin",
        whatIs:
          "O painel executivo com os principais indicadores de saúde da plataforma.",
        purpose:
          "Monitorar crescimento de usuários, pets, empresas, volume de pedidos/agendamentos e alertas pendentes.",
        howTo: [
          "Observe os badges laranjas nas abas do menu superior — eles indicam itens aguardando sua ação.",
          "Acompanhe diariamente a evolução de cadastros e movimentação.",
          "Use esta tela como ponto de partida da sua rotina administrativa.",
        ],
        example:
          'Se "Aprovações" mostrar badge 3 e "Fale Conosco" mostrar badge 2, comece por essas duas abas.',
      },
      {
        title: "2. Aprovações de Empresas e Profissionais",
        shortLabel: "Aprovações",
        href: "/admin/aprovacoes",
        whatIs:
          "A fila de revisão manual de novos profissionais e empresas cadastrados.",
        purpose:
          "Garantir segurança e evitar fraudes conferindo CPF/CNPJ, CNAE e dados antes de liberar vendas.",
        howTo: [
          "Analise os dados cadastrais, cidade, categoria e status do CNPJ/CNAE.",
          'Clique em "Aprovar" para liberar a página pública e o painel do prestador.',
          'Se houver inconsistência, clique em "Recusar" informando o motivo claro para correção.',
        ],
        example:
          'Empresa com CNPJ válido e CNAE de Petshop → Aprovar. Cadastro incompleto → Recusar com motivo: "Enviar endereço completo."',
      },
      {
        title: "3. Parceiros (Exército AXPet) e Comissões",
        shortLabel: "Parceiros",
        href: "/admin/parceiros",
        whatIs:
          "A gestão de influenciadores, embaixadores e comissões do programa de indicação em 3 níveis (MMN).",
        purpose:
          "Aprovar novos parceiros, auditar a árvore de indicações e controlar o pagamento de comissões.",
        howTo: [
          "Aprove ou recuse solicitações pendentes de novos parceiros.",
          "Confira a lista de Comissões a Pagar (Níveis 1, 2 e 3) geradas por vendas com link/cupom.",
          'Após fazer o Pix/transferência ao parceiro, marque a comissão como "Paga".',
        ],
        example:
          "Parceira @petlover indicou 12 vendas no mês → confira o valor consolidado e dê baixa após pagar.",
      },
      {
        title: "4. Eventos Pet",
        shortLabel: "Eventos",
        href: "/admin/eventos",
        whatIs:
          "O controle de eventos (feiras, encontros, palestras, vacinação) cadastrados por promotores.",
        purpose:
          "Aprovar eventos legítimos antes que apareçam na Comunidade e acompanhar emissão de ingressos QR Code.",
        howTo: [
          "Revise título, data, local, organizador e valores de ingresso.",
          "Aprove para publicar o evento automaticamente na vitrine de Eventos Pet.",
          "Acompanhe a quantidade de ingressos emitidos e check-ins realizados.",
        ],
        example:
          'Evento "Feira de Adoção Parque Ibirapuera" (gratuito) → confira data/local e clique em Aprovar.',
      },
      {
        title: "5. Usuários",
        shortLabel: "Usuários",
        href: "/admin/usuarios",
        whatIs:
          "O diretório de todas as contas cadastradas na AXPET (Tutores, Profissionais e Admins).",
        purpose:
          "Localizar qualquer usuário rapidamente, conferir papéis e gerenciar permissões administrativas.",
        howTo: [
          "Busque por nome ou e-mail para localizar a conta desejada.",
          "Verifique se o usuário é Tutor, Profissional/Empresa ou Administrador.",
          "Promova ou remova permissão de Admin apenas para pessoas de confiança da equipe.",
        ],
        example:
          'Precisa dar acesso admin a um sócio? Busque o e-mail dele aqui e ative a permissão de Administrador.',
      },
      {
        title: "6. Categorias",
        shortLabel: "Categorias",
        href: "/admin/categorias",
        whatIs:
          "O cadastro central de categorias de serviços e produtos exibidas nos filtros do site.",
        purpose:
          "Manter o catálogo organizado para que tutores encontrem exatamente o que procuram.",
        howTo: [
          "Adicione novas categorias com nome claro e slug amigável.",
          "Evite duplicar categorias parecidas (ex.: 'Banho' e 'Banho e Tosa').",
          "Desative categorias que não fizerem mais sentido sem perder histórico.",
        ],
        example:
          'Criar categoria "Fisioterapia Veterinária" para novos especialistas cadastrarem esse serviço.',
      },
      {
        title: "7. Comunidade Pet",
        shortLabel: "Comunidade",
        href: "/admin/comunidade",
        whatIs:
          "O painel de moderação de membros e publicações da Comunidade Pet.",
        purpose:
          "Manter um ambiente saudável, seguro e dentro das regras de boa conduta.",
        howTo: [
          "Verifique solicitações pendentes de participação (se houver).",
          "Revise publicações recentes e remova conteúdos que violem as regras (spam, golpes, ofensas).",
          "Bloqueie membros reincidentes quando necessário.",
        ],
        example:
          "Post vendendo produto proibido ou spam repetido → remova a publicação em um clique.",
      },
      {
        title: "8. Denúncias",
        shortLabel: "Denúncias",
        href: "/admin/denuncias",
        whatIs:
          "A fila de denúncias enviadas por usuários sobre posts, perfis ou comentários.",
        purpose:
          "Agir rápido em casos de abuso, fraude ou conteúdo impróprio protegendo a reputação da plataforma.",
        howTo: [
          "Abra cada denúncia com status Aberta para ler o motivo e ver o conteúdo denunciado.",
          "Tome a decisão (manter conteúdo ou remover/suspender).",
          "Marque a denúncia como Resolvida para manter a fila limpa.",
        ],
        example:
          'Denúncia de "Perfil falso" → verifique o cadastro e marque como Resolvida após tomar providência.',
      },
      {
        title: "9. Fale Conosco (Suporte)",
        shortLabel: "Suporte",
        href: "/admin/suporte",
        whatIs:
          "A caixa de entrada de dúvidas, problemas técnicos e sugestões enviadas pelo formulário de contato.",
        purpose:
          "Dar atendimento rápido aos usuários e coletar ideias reais de melhoria para o produto.",
        howTo: [
          "Leia as mensagens com status Aberto priorizando problemas que travem uso ou pagamento.",
          "Responda o usuário e registre sua resposta interna/status.",
          "Separe as melhores sugestões para o roadmap de próximas versões.",
        ],
        example:
          'Mensagem de tutor: "Não achei como adicionar meu marido no pet" → responda indicando Perfil → Meus Pets → Editar.',
      },
      {
        title: "10. Relatórios",
        shortLabel: "Relatórios",
        href: "/admin/relatorios",
        whatIs:
          "A área analítica de receitas, pedidos, agendamentos e desempenho da plataforma.",
        purpose:
          "Apoiar decisões de negócio, prestação de contas e acompanhamento de metas mensais.",
        howTo: [
          "Analise os totais por período e compare serviços vs. vendas da loja.",
          "Use os botões de exportação (CSV) quando precisar trabalhar os dados em planilha.",
          "Cruze estes números com as campanhas de marketing e parceiros.",
        ],
        example:
          "No fechamento do mês, exporte o relatório de pedidos e agendamentos para conciliar com o Asaas.",
      },
      {
        title: "11. Anúncios e Pacotes de Créditos",
        shortLabel: "Anúncios",
        href: "/admin/anuncios",
        whatIs:
          "O controle total dos 7 espaços de anúncio (Home, Busca, Loja, Feed, Stories e Reels) e dos pacotes de créditos.",
        purpose:
          "Definir preços (ou 0 = grátis na fase de lançamento), limite de vagas, frequência no feed e acompanhar cliques/CTR.",
        howTo: [
          'Defina "Créditos / dia" em cada espaço (coloque 0 para liberar campanhas grátis na fase inicial).',
          'Ajuste "Vagas na vitrine" (ex.: 6) ou "A cada X posts" no Feed (ex.: 6).',
          "Edite os pacotes de créditos à venda e acompanhe o desempenho das campanhas ativas.",
        ],
        example:
          "Fase inicial: deixe Destaque no Topo = 0 créditos/dia e Feed Nativo = a cada 6 posts para atrair os primeiros anunciantes.",
      },
      {
        title: "12. Base de Conhecimento do Caramelo IA",
        shortLabel: "Caramelo IA",
        href: "/admin/caramelo",
        whatIs:
          "O cérebro editável do Caramelo IA, onde você cadastra textos e PDFs oficiais da AXPET.",
        purpose:
          "Ensinar o Caramelo IA a responder com precisão sobre regras, promoções, TelePet e políticas sem precisar programar.",
        howTo: [
          "Adicione um título, categoria e o conteúdo em texto (ou envie um arquivo .txt/.pdf).",
          "Ative ou desative itens conforme promoções ou regras mudarem.",
          "Quanto mais claros e objetivos os textos, melhores ficam as respostas da IA.",
        ],
        example:
          'Título: "Política de Cancelamento" | Conteúdo: "Agendamentos podem ser cancelados gratuitamente até 24h antes."',
      },
      {
        title: "13. Caramelo Admin (IA Gerencial)",
        shortLabel: "Caramelo Admin",
        href: "/admin/caramelo-admin",
        whatIs:
          "Um assistente exclusivo do administrador para consultar dados da plataforma em linguagem natural.",
        purpose:
          "Obter respostas rápidas sobre números e tendências com segurança (somente leitura, sem risco de alterar o banco).",
        howTo: [
          "Digite perguntas diretas sobre cadastros, pedidos, agendamentos ou categorias.",
          "Use os botões de sugestão rápida para consultas frequentes.",
          "Todas as consultas ficam registradas no histórico de auditoria.",
        ],
        example:
          'Pergunte: "Quantos novos tutores e empresas se cadastraram nos últimos 30 dias?"',
      },
      {
        title: "14. Banners da Home",
        shortLabel: "Banners Home",
        href: "/admin/banners",
        whatIs:
          "O gerenciador dos slides principais exibidos no topo da página inicial.",
        purpose:
          "Destacar campanhas sazonais, lançamentos, Clube AXPet ou parceiros estratégicos.",
        howTo: [
          "Envie uma imagem horizontal de boa qualidade, título, subtítulo e link de destino.",
          "Defina a ordem de exibição (1, 2, 3...) e ative ou desative quando a campanha acabar.",
          "Sempre teste o link clicando no banner na Home após salvar.",
        ],
        example:
          'Banner 1: "Black Pet AXPET — Até 40% OFF em rações selecionadas" → Link: /cachiblack.',
      },
      {
        title: "15. Configurações Gerais",
        shortLabel: "Configurações",
        href: "/admin/configuracoes",
        whatIs:
          "O painel mestre de regras financeiras, MMN, prazos, aprovação automática e links externos.",
        purpose:
          "Ajustar o funcionamento global da AXPET sem precisar alterar código.",
        howTo: [
          "Defina taxa da plataforma, prazo de cancelamento gratuito e raio padrão de busca (km).",
          "Configure os percentuais do MMN (respeitando o teto máximo de 10% somando os 3 níveis).",
          "Ajuste mensagem de boas-vindas do Caramelo, links do TelePet/Revista e clique em Salvar.",
        ],
        example:
          "MMN: Nível 1 = 5%, Nível 2 = 3%, Nível 3 = 2% (Total = 10%) | Raio padrão: 15 km.",
      },
    ],
  },
};
