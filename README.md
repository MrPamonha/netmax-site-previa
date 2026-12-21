# NetMax: prévia do novo site

Prévia estática para avaliação. O site oficial continua em netmaxscm.com.br.

- `index.html` e `inicio.js`: página inicial.
- `ping.html` e `ping.js`: monitor de ping, em página própria.
- `medidor.js`: medição usada nas duas páginas. `comum.js`: menu e links do WhatsApp.
- O Pages publica a branch `gh-pages`. Ao mudar algo na `main`, envie também para ela: `git push origin main:gh-pages`.

## O que é exemplo

- Os planos Essencial, Família e Gamer, as ofertas, o Wi-Fi incluso, a instalação grátis e os serviços para empresas são fictícios.
- No monitor, a aba "Sua conexão" mede de verdade, por HTTPS. A aba "Rede NetMax" usa números simulados (`simular()` em `ping.js`); para dados reais, ler um JSON gerado a partir do Zabbix.

## Para virar o site oficial

Trocar os textos de exemplo e tirar a faixa de prévia e a tag `robots` das duas páginas.
