# RastroLead

RastroLead é uma aplicação de prospecção B2B para agências e freelancers que oferecem sites a negócios locais. A busca qualifica a presença digital, o editor cria uma prévia por segmento e o pipeline acompanha a negociação.

## Executar localmente

Use Node.js 22.13 ou mais recente. O painel exibe empresas cadastradas manualmente ou importadas do Google Places.

```sh
npm ci
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000). Para verificar o projeto, execute `npm run typecheck` e `npm run build`.

## Testar o fluxo

1. Abra **Descobrir leads**. Use segmento, cidade, bairro ou CEP, raio e presença digital para refinar a busca.
2. Clique em **Gerar site demonstração**. Para um cadastro manual, preencha nome real, segmento, cidade e WhatsApp confirmado em **Cadastrar lead** e escolha **Salvar e criar prévia**. Edite os textos e as cores e alterne entre desktop e celular.
3. No painel Visual, selecione uma foto vinculada ao estabelecimento pelo Google Places ou envie uma foto real da fachada ou do interior em JPG, PNG ou WebP de até 4 MB. Publique a prévia e copie o link. Abra-o em outra aba e clique em **Solicitar ativação** para ver o pedido no painel de sites.
4. Copie uma das abordagens para WhatsApp, Instagram ou e-mail. Registre o envio e mova o lead pelo Kanban.

## Buscar com IA

Em **Descobrir leads**, escreva uma busca como “Encontre barbearias em Campinas, num raio de 10 km, com nota mínima de 4,5 e sem site cadastrado.” Clique em **Preencher filtros**, revise as sugestões e clique em **Buscar leads**.

A IA interpreta o pedido. Os resultados reais vêm do Google Places e podem ser conferidos no Maps quando o link estiver disponível. Sem a chave da OpenAI, o RastroLead interpreta frases comuns em português localmente. Para consultar empresas, configure a chave do Google Places no servidor.

## Integrações

Copie `.env.example` para `.env.local` ao habilitar serviços externos. As chaves ficam no servidor.

| Variável | Uso |
| --- | --- |
| `GOOGLE_PLACES_API_KEY` | Ativa o Google Places API (New). A busca recupera negócios e a geração acrescenta detalhes disponíveis, incluindo horários, avaliações e fotos com atribuição. |
| `GOOGLE_GEOCODING_API_KEY` | Chave opcional do Geocoding API para resolver cidade, bairro ou CEP. O servidor também pode usar a chave do Places com Geocoding habilitado. |
| `GOOGLE_PAGESPEED_API_KEY` | Ativa auditorias amostrais de desempenho via PageSpeed Insights API. O filtro também identifica URLs HTTP no cadastro. |
| `OPENAI_API_KEY` | Ativa a interpretação de buscas em linguagem natural e a criação de textos pela OpenAI. Se o serviço estiver indisponível, o app usa interpretação local e textos por segmento. |
| `OPENAI_MODEL` | Modelo utilizado para a geração. O padrão é `gpt-4o-mini`. |
| `RASTROLEAD_ACCESS_PASSWORD` | Senha do operador do workspace. |
| `RASTROLEAD_SESSION_SECRET` | Segredo de sessão com pelo menos 32 caracteres. Configure junto com a senha. |
| `RASTROLEAD_DATA_DIR` | Diretório gravável em que o SQLite é mantido. O padrão é `.rastrolead`. |
| `RASTROLEAD_ACTIVATION_URL` | URL opcional de um canal de contato para quem solicitar a ativação. |

O SQLite mantém os dados de negócios utilizados nas prévias. Ao habilitar o Google Places, confira os termos da API para armazenar e exibir esses dados. [Políticas do Google Places](https://developers.google.com/maps/documentation/places/web-service/policies)

Para adicionar uma empresa que você já conhece, use **Cadastrar lead** na tela **Descobrir leads**. O cadastro manual funciona sem Google Places e aparece no pipeline. No resultado de um lead real, use **Adicionar WhatsApp** ou **Corrigir WhatsApp** para cadastrar um número com DDD que você conferiu com a empresa. Quando o Google Places fornece o telefone comercial, o painel exibe o número e oferece a opção de ligar se o formato for válido. Confirme o número do WhatsApp com a empresa. O WhatsApp fica disponível na busca e no site, e abre com a mensagem preenchida na aba de abordagem. O registro de proposta enviada é manual.

## Hospedagem

A aplicação usa Next.js App Router, React, TypeScript, Tailwind CSS, Lucide e SQLite em um workspace único. Para hospedar, use um servidor Node.js com volume persistente e execute `npm run build` e `npm start`. Configure a senha e o segredo de sessão e sirva o painel por HTTPS. Preserve o diretório do banco entre reinicializações.

As prévias publicadas ficam em `/preview/<slug>`, abertas para quem recebe o link. Use o painel no domínio HTTPS que será compartilhado com os leads. Links gerados em localhost funcionam no computador que executa a aplicação.

## Imagens

O banner do painel foi gerado para o RastroLead. As fotos ilustrativas dos modelos são do Unsplash. [Restaurante](https://images.unsplash.com/photo-1517248135467-4c7edcad34c4) · [Mercado](https://images.unsplash.com/photo-1542838132-92c53300491e) · [Indústria](https://images.unsplash.com/photo-1565043589221-1a6fd9ae45c7) · [Loja](https://images.unsplash.com/photo-1441986300917-64674bd600d8) · [Clínica](https://images.unsplash.com/photo-1629909613654-28e377c37b09) · [Oficina](https://images.unsplash.com/photo-1486262715619-67b85e0b08d3)
