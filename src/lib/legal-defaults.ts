export function getDefaultTermsOfUse(platformName = "AXPET", supportEmail = "contato@axpet.com.br"): string {
  return `1. ACEITAÇÃO DOS TERMOS
Ao criar uma conta, acessar ou utilizar a plataforma ${platformName} — Rede Social Pet ("${platformName}"), você declara que leu, compreendeu e concorda integralmente com estes Termos de Uso, com a Política de Privacidade e com as diretrizes da Lei Geral de Proteção de Dados (LGPD — Lei nº 13.709/2018). Caso não concorde com alguma condição, não utilize a plataforma.

2. O QUE É A ${platformName}
A ${platformName} é uma plataforma digital que integra:
a) Rede Social Pet: criação de perfis de pets, publicações no feed, stories, reels, curtidas, comentários e interação entre tutores, profissionais e empresas;
b) Serviços e Agendamentos: busca, comparação e agendamento de serviços pet (banho e tosa, veterinário, passeador, adestramento, hospedagem, entre outros) prestados por profissionais autônomos e empresas parceiras;
c) E-commerce Pet: vitrine e intermediação de compra de produtos pet oferecidos por empresas cadastradas;
d) Prontuário / Carteirinha do Pet: registro privado de vacinas, vermífugos, remédios, procedimentos, exames e observações relevantes de saúde;
e) Caramelo IA: assistente virtual de caráter informativo para orientar tutores sobre serviços, produtos e cuidados básicos.

3. CADASTRO, PERFIS E VERIFICAÇÃO DE SEGURANÇA
3.1. Para utilizar recursos completos, o usuário deve ter pelo menos 18 anos (ou estar legalmente assistido) e fornecer informações verdadeiras, completas e atualizadas.
3.2. A plataforma oferece contas de Tutor de Pet e de Profissional / Empresa (com atuação por CPF para autônomos ou CNPJ para empresas pet).
3.3. Para contas com CNPJ, a ${platformName} realiza validação em tempo real junto à Receita Federal para conferir a regularidade cadastral (situação ATIVA) e a compatibilidade da atividade econômica (CNAE) com o mercado pet. Cadastros incompatíveis são bloqueados automaticamente para prevenção a fraudes.
3.4. A ativação pública de profissionais e empresas pode passar por análise manual da equipe administrativa antes de ficar visível na plataforma.
3.5. O usuário é integralmente responsável pela confidencialidade de sua senha e por todas as ações realizadas em sua conta.

4. PAPEL DE INTERMEDIADORA E RESPONSABILIDADES
4.1. A ${platformName} atua como intermediadora tecnológica entre tutores e prestadores/vendedores independentes.
4.2. Os profissionais autônomos, clínicas, petshops e lojas parceiras são exclusivamente responsáveis pela qualidade, segurança, licenças sanitárias/CRMV, emissão de nota fiscal, cumprimento de horários, garantia e entrega dos serviços e produtos anunciados.
4.3. Tutores são responsáveis pela veracidade das informações do pet (incluindo data de nascimento, alergias, vacinas e observações comportamentais ou clínicas relevantes para o atendimento).

5. AGENDAMENTOS, PAGAMENTOS, SPLIT E CANCELAMENTOS
5.1. Os pagamentos online realizados na plataforma são processados por instituição de pagamento parceira (Asaas), com divisão automática de valores (split) conforme a comissão vigente configurada na plataforma.
5.2. Prazos de confirmação de agendamentos, políticas de cancelamento e eventuais reembolsos seguem as regras exibidas no momento da contratação e configuradas pela administração da ${platformName}.
5.3. No e-commerce pet, o estoque, a preparação e a entrega dos produtos são de responsabilidade da empresa vendedora, respeitando o Código de Defesa do Consumidor (Lei nº 8.078/1990), incluindo o direito de arrependimento em até 7 (sete) dias corridos após o recebimento para compras online.

6. PRONTUÁRIO E CARTEIRINHA DE SAÚDE DO PET
6.1. A carteirinha de saúde do pet é privada por padrão. O tutor pode optar por compartilhá-la com o profissional no momento do agendamento.
6.2. Profissionais e clínicas com agendamento confirmado ou concluído podem registrar novos procedimentos, medicações, vacinas, vermífugos ou exames na ficha do pet, com identificação de autoria, sem permissão para alterar ou apagar registros anteriores do tutor.

7. REDE SOCIAL PET E CONDUTA DA COMUNIDADE
7.1. É estritamente proibido publicar conteúdo que envolva maus-tratos a animais, discurso de ódio, assédio, nudez, violência, fraudes, spam ou violação de direitos autorais e de imagem de terceiros.
7.2. Qualquer usuário pode denunciar publicações ou perfis inadequados. A ${platformName} poderá remover conteúdos e suspender ou encerrar contas que violem estes Termos.
7.3. Ao publicar fotos, vídeos e textos públicos na rede social, o usuário concede à ${platformName} licença gratuita e não exclusiva para exibi-los dentro da plataforma enquanto estiverem publicados.

8. ASSISTENTE VIRTUAL CARAMELO IA
O Caramelo IA tem finalidade exclusivamente informativa e de apoio à navegação na plataforma. Suas respostas NÃO constituem diagnóstico, prescrição ou consulta médico-veterinária. Em casos de sintomas, acidentes ou emergências, procure imediatamente um médico-veterinário presencial.

9. PROPRIEDADE INTELECTUAL
A marca ${platformName}, logotipos, mascote Caramelo IA, layout, códigos-fonte e demais elementos visuais são protegidos pela legislação de propriedade intelectual e não podem ser reproduzidos sem autorização expressa.

10. ALTERAÇÕES E FORO
Estes Termos podem ser atualizados periodicamente para refletir melhorias legais ou operacionais. A data da última atualização estará sempre visível nesta página. Aplica-se a legislação brasileira, ficando eleito o foro do domicílio do consumidor (ou da sede da ${platformName}, nas relações empresariais) para dirimir eventuais controvérsias.

Dúvidas sobre estes Termos? Fale conosco pelo e-mail: ${supportEmail}.`;
}

export function getDefaultPrivacyPolicy(platformName = "AXPET", supportEmail = "contato@axpet.com.br"): string {
  return `1. COMPROMISSO COM A SUA PRIVACIDADE
A ${platformName} — Rede Social Pet valoriza a privacidade e a transparência no tratamento dos dados pessoais de tutores, profissionais e representantes de empresas parceiras, em total conformidade com a Lei Geral de Proteção de Dados Pessoais (LGPD — Lei nº 13.709/2018) e o Marco Civil da Internet (Lei nº 12.965/2014).

2. DADOS PESSOAIS QUE COLETAMOS
2.1. Dados de cadastro e autenticação: nome completo, e-mail, telefone/WhatsApp, foto de perfil e credenciais de acesso (senhas armazenadas com criptografia irreversível).
2.2. Dados de profissionais e empresas: CPF ou CNPJ, razão social, nome fantasia, endereço comercial, CNAE obtido na Receita Federal, serviços, produtos e dados bancários/carteira para recebimento de repasses (processados via Asaas).
2.3. Dados dos pets e prontuário: nome, espécie, raça, data de nascimento, porte, sexo, fotos, observações relevantes para especialistas, histórico de vacinas, vermífugos, remédios, procedimentos e anexos de exames/laudos (armazenados em área privada).
2.4. Dados de uso, agendamentos e pedidos: histórico de agendamentos, compras, avaliações, endereços de entrega, notificações, interações na rede social e mensagens enviadas ao Caramelo IA.
2.5. Localização (opcional): utilizada apenas quando autorizada pelo usuário no navegador para localizar serviços pet próximos ("Perto de mim").

3. PARA QUE UTILIZAMOS SEUS DADOS (BASES LEGAIS — LGPD)
- Execução de contrato (Art. 7º, V): criar sua conta, realizar agendamentos, processar pagamentos/split, viabilizar entregas da loja e manter o prontuário do pet.
- Cumprimento de obrigação legal ou regulatória (Art. 7º, II): validação fiscal de CNPJ/CNAE, prevenção a fraudes, guarda de registros de acesso e obrigações tributárias.
- Legítimo interesse (Art. 7º, IX): segurança da plataforma, moderação de denúncias, prevenção contra abusos e melhoria contínua da experiência.
- Consentimento (Art. 7º, I): uso de geolocalização no navegador, compartilhamento da carteirinha de saúde do pet com um profissional específico e comunicações opcionais.

4. COMPARTILHAMENTO DE DADOS
A ${platformName} NÃO vende dados pessoais. Compartilhamos apenas o estritamente necessário com:
a) Profissionais e empresas parceiras escolhidos por você em um agendamento ou pedido (nome, contato, endereço de entrega quando aplicável e dados/prontuário do pet quando autorizado);
b) Gateway de pagamentos (Asaas) para processamento de PIX, cartão de crédito e divisão automática de valores (split);
c) Provedores de infraestrutura em nuvem, banco de dados e armazenamento seguro (Supabase e Cloudflare);
d) Provedor de Inteligência Artificial (Google Gemini) exclusivamente para processar perguntas enviadas voluntariamente ao chat do Caramelo IA;
e) Autoridades públicas ou judiciais, mediante obrigação legal ou ordem judicial.

5. SEGURANÇA E ARMAZENAMENTO
Adotamos medidas técnicas e administrativas robustas, incluindo criptografia em trânsito (HTTPS/TLS), controle rigoroso de acesso por linha no banco de dados (Row Level Security — RLS), buckets privados para documentos e exames com links temporários assinados e monitoramento contra acessos não autorizados.

6. COOKIES E TECNOLOGIAS SIMILARES
Utilizamos exclusivamente cookies essenciais para manter sua sessão autenticada, preservar seu carrinho de compras e registrar sua ciência sobre esta política. Não utilizamos cookies invasivos de venda de perfil publicitário.

7. RETENÇÃO E EXCLUSÃO DE DADOS
Mantemos seus dados apenas pelo tempo necessário para cumprir as finalidades descritas ou obrigações legais/fiscais (como prazos do Código Civil, Código Tributário e Marco Civil da Internet). Você pode excluir seus pets, registros e publicações diretamente na plataforma ou solicitar a exclusão definitiva da conta pelo nosso canal de privacidade.

8. SEUS DIREITOS E CONTATO DO ENCARREGADO (DPO)
Você pode exercer a qualquer momento todos os direitos previstos no Art. 18 da LGPD (acesso, correção, portabilidade, eliminação e revogação de consentimento). Consulte nossa página dedicada de LGPD em /lgpd ou entre em contato diretamente com o Encarregado pelo Tratamento de Dados (DPO): ${supportEmail}.`;
}
