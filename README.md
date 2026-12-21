# NetMax: prévia do novo site

Prévia estática para avaliação. O site oficial continua em netmaxscm.com.br.

- `index.html`, `style.css`, `app.js`: a página inteira, sem etapa de build.
- Monitor, aba "Sua conexão": medição real, por HTTPS, feita no navegador do visitante.
- Monitor, aba "Rede NetMax": números **simulados** (`simular()` em `app.js`). Para usar dados reais, trocar por uma leitura de um JSON gerado a partir do Zabbix.
- Para virar o site oficial: tirar a faixa de prévia e a tag `robots` do `index.html`.
