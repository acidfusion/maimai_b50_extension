// International CiRCLE / CiRCLE PLUS snapshot. Chart data from DXRating
// (dxrating.net, 2026-12-19). All player scores and badges are fictional.
// title, type, difficulty, level, constant, notes, achievement, FC, sync, DX score, jacket
import { buildIndex } from './songs.js';
import { buildB50 } from './b50.js';

const recent = [
  ["チルノのパーフェクトさんすう教室", 'dx', 'master', '13', 13.0, 693, 100.5325, "fc", null, 1894, 'd76db1f6abc2d604ebb0139eda2e78582c59eb30de85eac0295b29fdaf8def9f'],
  ["彩りキャンバス", 'dx', 'master', '13', 13.0, 466, 100.6242, null, "fs", 1292, '0f4c6d4515f0c1cb06334701d18aad30451d6e5cede2066461eaad1b5febc044'],
  ["Overdose", 'dx', 'master', '13', 13.0, 468, 100.7159, "ap", null, 1316, '50ce0572b198290311ffecdcc6556f08b4ada72d2a4df3f9884bde65f38b64c4'],
  ["Unwelcome School", 'dx', 'remaster', '14', 14.1, 960, 100.8076, "fc", null, 2739, '23ab67b13ca0aa29ec167dda513c02b0cf98de21cd8c8776f9acdda3dec89c01'],
  ["サイエンス", 'dx', 'master', '13', 13.0, 750, 100.5143, null, "fsp", 2068, '514e56928b99bb14e29cb096e006d75982d6d4aa9e39486feaf2593a7deb03b7'],
  ["拝啓、最高の思い出たち", 'dx', 'master', '13', 13.0, 717, 100.6060, "fc", null, 2006, 'abc465389781c16b68adcd3bac4fedc8b3654d976d2ab84da521bb64a8bc07f3'],
  ["はじまりの未来", 'dx', 'master', '13', 13.0, 623, 100.6977, null, "fdx", 1768, '2fa76cbe8ff01b6ef36592a8832d959bfcd5785e9865ce13b0375bfcfbb227bb'],
  ["テトリス", 'dx', 'remaster', '13+', 13.7, 941, 100.7894, "ap", null, 2581, 'c9d69620376431713e871dc5f95ec50b6789ae3cc13477fec791b1687eb290fb'],
  ["鬼女紅妖", 'dx', 'master', '14', 14.1, 934, 100.8811, "fc", null, 2599, 'ad9737d3fd62b76ebdae69b93e3ce6bc5798c3562d98abb6eafd409f62410b0b'],
  ["怪盗Rのテーマ", 'dx', 'master', '13', 13.2, 647, 100.5878, null, null, 1826, '7408bb9187adab91641af8200bc56f409efa311c1c177acb5073c2e9f7d4a94c'],
  ["どんぐりGAME", 'dx', 'master', '13+', 13.6, 608, 100.6795, "fc", null, 1740, '179913407b1db857cce906358ede88589c2f95da5c3d10fdc9ac24c516fd424b'],
  ["お返事まだカナ？おじさん構文！", 'dx', 'master', '13+', 13.6, 793, 100.7712, null, "fs", 2194, '28bcd3ea1d046a2bfba0e7d1dedfb417501747c596a4162f83b259f60d77a449'],
  ["Intergalactic Bound", 'dx', 'master', '13', 13.1, 606, 100.8629, "ap", null, 1701, '9a111be2df7e707637a4a5cfef3541f27c059f5620c323cf6b4b1a55d234b37e'],
  ["Here the Our MIRAI!", 'dx', 'master', '13', 13.2, 766, 100.5696, "fc", null, 2181, 'fb818abb8fb53cbde865b4953df416d34a13a50870c5115c5fd440ffc4217d08'],
  ["BAD∞END∞NIGHT", 'dx', 'master', '13', 13.5, 618, 100.6613, null, "fsp", 1700, '5e773dbef94ce6e9b693d0ffb44690fe941d372aec9b4dbf78d7005c7b695bf5'],
];
const past = [
  ["Grievous Lady", 'dx', 'master', '14', 14.2, 988, 100.1532, "fc", null, 2758, '31ac770f045a51cc274a65b9f29488deba2e71acdd414fc24045ae8d34b9f736'],
  ["Ether Strike", 'dx', 'master', '13+', 13.9, 852, 100.8447, null, "fdx", 2412, 'b9809aa3f33064cc7373073cb2ad637609ab5b6ef24539468dac51171cd9afe1'],
  ["Oshama Scramble!", 'dx', 'master', '13+', 13.6, 1000, 101.0000, "app", null, 2937, 'bc7cd87b2a854f63049f834d7ecd9733724424188dc1dae53b33234c70d585b1'],
  ["Cyaegha", 'dx', 'master', '13+', 13.8, 946, 100.6431, "fc", null, 2626, 'bcc9951877d7ec31a94d267d093f1933a62f9bfc0fd30ec4379e18d18a50c25c'],
  ["Black Lair", 'dx', 'master', '13+', 13.8, 834, 100.7348, null, null, 2349, 'e11a63816955d5d27d949aa8a3363f62a46ce2462bf013451b59e8010cf475ca'],
  ["NULCTRL", 'dx', 'master', '13+', 13.9, 897, 100.8265, "fc", null, 2562, '2bc92c2ccf0dc31b7ac23c2e846bcfce0c30445dc9157aa25b658454d4e58fd7'],
  ["MAXRAGE", 'dx', 'master', '13+', 13.8, 938, 100.5332, null, "fs", 2590, '3d63e8574fb1ce6b571cbc21bb14c980a24738e0f36e109a1fe5ac8c46b917bc'],
  ["LANCE", 'dx', 'master', '13+', 13.9, 860, 100.6249, "fcp", null, 2409, '8a47022d9af07e6802eb1791d8be43e690ce1cbbaeb8a1866aec525815fdc32b'],
  ["Fragrance", 'std', 'master', '14', 14.2, 655, 100.3768, "fc", null, 1861, '0ecab941e218b4f8828451af340524a74fb786e9f65d2122eafcec15cc658db4'],
  ["Calamity Fortune", 'dx', 'master', '13+', 13.6, 935, 100.8083, null, "fsp", 2567, '84e1340f3193eeef9dd152ebc9ed324e4c23471a9608653bca5f7cbd76665e3f'],
  ["脳漿炸裂ガール", 'std', 'master', '14', 14.1, 678, 100.3281, "fc", null, 1889, '5db6d9816b387ecc6b30bef27ec0787619b54ec01af68b7c02931edeed4aee63'],
  ["Reach For The Stars", 'std', 'master', '13+', 13.9, 549, 100.6067, null, "fdx", 1551, '92fa2c16e9e454eac925e00f203fb3f4c78ce41c707fc05884d9617f132a0d49'],
  ["CHAOS", 'dx', 'master', '13+', 13.9, 823, 100.6984, "fcp", null, 2358, 'b75894ee0376ee63f52dfed38f6a6a5c0f07f91cf95a1651460acb47f76aff08'],
  ["Maboroshi", 'dx', 'master', '14', 14.2, 944, 100.4675, "fc", null, 2615, '4c891fd1abc9b728df7a38a4c67e18e459ed87bc0bcc1f0c0fd1cd75ab2097d6'],
  ["Entrance", 'dx', 'master', '13+', 13.7, 683, 100.8818, null, null, 1919, '8cddc9726734492bf5f558d2e1c9584710f132cde5c351e9817bddcc033bf1de'],
  ["モ°ルモ°ル", 'dx', 'master', '13+', 13.9, 915, 100.5885, "fc", null, 2608, '5373c43e8e39c5daa41f09f2482c0e89d6764eb63039cb1beb4cdafc89b55da7'],
  ["Dreadnought", 'dx', 'master', '13+', 13.9, 932, 100.3012, null, "fs", 2568, '595b4736e72dbabc95b89af24b857cea99bcdf20b1105553c918fafaf60ced06'],
  ["8-EM", 'dx', 'master', '13+', 13.8, 824, 100.7719, "fcp", null, 2303, '69c47423f29adba2de9568c14c7dec8dd6e9426c0c7c50167bd8dd1e5f435524'],
  ["My My My", 'dx', 'master', '13+', 13.7, 816, 100.8636, "fc", null, 2313, '84db3f16849b6037fe4f08eada5a9c4accea799fc60bd304ae067ab1f22206da'],
  ["Sound Chimera", 'dx', 'master', '13+', 13.9, 981, 100.2249, null, "fsp", 2688, '61f1385c88dd2b6fd53f7f9a5881915ccdaeb86b1641afdfb09182d017932978'],
  ["Sun Dance", 'std', 'remaster', '14', 14.0, 535, 100.6620, "fc", null, 1487, '30589386357db48bec3d2a26e314cb60a19a0ce09266d79e5f0a60a3cdbdaaa7'],
  ["Beat Of Mind", 'std', 'remaster', '14', 14.2, 777, 100.1923, null, "fdx", 2191, '96246c9fe1f280ed589042129b57eca5b1523781f61de4100f338cc91f015e2f'],
  ["Last Samurai", 'dx', 'master', '13+', 13.9, 449, 100.8454, "fcp", null, 1284, '2296db399affd5fc51a1a92af366bc25026f3694475c6749e49cb8050cc76677'],
  ["Starry Colors", 'dx', 'master', '14', 14.0, 930, 100.5521, "fc", null, 2571, '8e971823bbb151458c778cc38efa74be319be1710457547f1f54f43cd58e2814'],
  ["enchanted love", 'dx', 'master', '13+', 13.7, 576, 100.9592, "ap", null, 1669, 'f013d7de2376d2ab3fc50ac6da7a0634a405719b794d0aa09de97fc853031846'],
  ["竹", 'dx', 'master', '14', 14.2, 971, 100.2918, "fc", null, 2762, 'bf917dca342a26c89b0170691937bb26edbbed3f719b243a0ce0fa894ddb4912'],
  ["PANDORA PARADOXXX", 'std', 'expert', '13+', 13.9, 855, 100.8272, null, "fs", 2350, '658fe4921a6bcfff951cbd362636a6970d5bbb1df0587ac7819dcccb962c9bd6'],
  ["ハードコア・シンドローム", 'dx', 'master', '13+', 13.9, 1096, 100.5339, "fcp", null, 3057, 'c8500bbd109efb2e070d8636e73493b744d81671fa27c268aec883e70f158b83'],
  ["カゲロウデイズ", 'std', 'remaster', '14', 14.1, 876, 100.4129, "fc", null, 2478, 'a12e92a73087d0568a87563ae78945099febd1f5dd6c8bf2fcddb7e85bb9ed8a'],
  ["系ぎて", 'dx', 'expert', '13+', 13.8, 742, 100.7173, null, "fsp", 2028, '3a914643f53b41ab5b3f0be0bb501b895a52660f8c78f8317a87a7669efc7930'],
  ["ナイト・オブ・ナイツ", 'std', 'remaster', '14', 14.4, 1001, 100.8090, "ap", null, 2776, 'a9ecc1e80667056bc5cbb75e81923782746a5a83aaef06242b2a1770c35c1e63'],
  ["ウサテイ", 'std', 'master', '14', 14.0, 646, 100.2732, null, "fdx", 1817, 'd556845c5bbf03fce7dd41ef7f69d32459ccd237e4c23f980b28675ac675d283'],
  ["ネコ日和。", 'dx', 'master', '13+', 13.7, 631, 100.9133, "fcp", null, 1829, '4de607204098ec4d30eee2651ea5a0e6b470fcd3553c582cc0d9b6dbbff3e8e8'],
  ["oboro", 'dx', 'master', '13+', 13.7, 664, 100.6991, "fc", null, 1831, '11a38c8290dead83ab1af5a375072247108af71880dbaff7b5b85626690e2583'],
  ["Dragoon", 'dx', 'master', '13+', 13.7, 707, 100.7908, null, null, 1978, '434dc1342db00b19ce5963c43f1c8234b0bb77d20bf951978a79089cb2b28e97'],
];

export function buildDemo() {
  const songs = [];
  const charts = [];
  for (const group of [recent, past]) {
    for (const [title, kind, difficulty, level, constant, notes, achievement, fc, sync, dxScore, jacket] of group) {
      const sheet = {
        type: kind, difficulty, level, internalLevel: String(constant), internalLevelValue: constant,
        regions: { intl: true }, noteCounts: { total: notes },
      };
      songs.push({ title, imageName: jacket + '.png', sheets: [sheet] });
      charts.push({ title, kind, difficulty, level, achievement, fc, sync, dxScore, dxScoreMax: notes * 3, isNew: group === recent });
    }
  }
  const index = buildIndex({ songs, versions: [] }, 'intl');
  return buildB50({
    source: 'demo', region: 'intl', player: { name: 'DEMO', rating: null },
    scrapedAt: '2026-12-21T12:00:00', charts,
  }, index);
}
