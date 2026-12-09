// Ajustes manuais de times e competições, válidos para todos os usuários.
// Só quem mexe no repositório altera este arquivo. O app aplica estas regras
// sempre que abre e depois de cada importação ou atualização semanal.
//
// match: como o item chega hoje no app. Para time, o nome original ou o id da ESPN.
//        Para competição, o código da liga (exemplo: "eng.1") ou o nome original.
// name:  nome novo (opcional).
// logo:  caminho de uma imagem nas pastas logos/times ou logos/competicoes (opcional).
//
// Exemplo:
//   { match: "Bayern Munich", name: "Bayern de Munique", logo: "logos/times/bayern.png" }
window.CTRL_OVERRIDES = {
  teams: [],
  comps: []
};
