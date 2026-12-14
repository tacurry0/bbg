// KBO • dimensions in authored metres. Horizontal coordinates run screen left → right.
// Each pair of ads/upper dimensions means [centre/half, width/(2*half)].
// Distances sampled at 1 m on the supplied GLBs. Heights and lateral reprojections
// are estimates for the centre lens, NOT surveyed architecture or physics.
// The source timings identify inspected KBO preview stills, not continuous video.
// v396 geometry only; artwork is stored separately. No external requests, matches, logos or frames.
globalThis.BbgBackstopKorea = (() => {
  'use strict';
  function wall(depths, height, style='curved') {
    const half=depths.length-1;
    // Padding at 0.5 m often sits in front of the stair riser that the
    // generic multiray survey finds. Preserve its outline, including returns.
    const anchors=Array.from({length:81},(_,i)=>{
      const d=depths[Math.abs(i-40)];
      return d===undefined ? null : [d,height];
    });
    return {half,depth:depths[0],height,curve:Math.max(0,depths[0]-depths[half]),style,anchors};
  }
  function still(key,date,seconds,features) {
    return {url:'https://www.youtube.com/watch?v='+key,date,kind:'storyboard',seconds,features};
  }
  return Object.freeze({
    jamsil:{
      ...wall([18.50,18.36,18.25,18.14,18.04,17.93,17.82,17.72,17.46,17.07,16.67,16.28,15.88,15.49,15.09],1.32,'facet'),
      wall:'#222535',trim:'#3d414e',track:'#ac7758',seat:['#29303c','#393747','#56444a'],
      ads:[[-.746,.216,'#475760',''],[-.287,.222,'#344651',''],[.182,.232,'#435461','']],
      gallery:[1.32,3.05],galleryHalf:12,
      galleryAds:[[-.586,.15,'#515766','',.12,.90],[-.096,.158,'#424a58','',.12,.90]],
      gates:[[-.345,.085,'window']],
      row:{count:4,rise:.47,step:1.14,aisles:[]},net:{height:5.1,posts:[]},
      ref:still('l2EyGrczvbE','2026-10-12',[6],['下段は太い縦枠で三分割','一回り細い上段は二面で中央が抜ける','その隙間に暗い本部席、下段との間に段差'])
    },
    gocheok:{
      ...wall([15.49,15.31,15.16,15.01,14.86,14.71,14.59,13.79,13.03,12.27,11.51,10.79,9.72],1.40,'facet'),
      wall:'#232540',trim:'#53445a',track:'#984940',seat:['#433546','#522f3c','#4a2c37'],
      ads:[[-.294,.646,'#3b3f58','',.77,.89]],
      gates:[],row:{count:4,rise:.46,step:1.06,aisles:[]},net:{height:5.8,posts:[]},
      ref:still('I2zvspvYAtM','2026-09-06',[3,1,2,4],['左側に太い無地の返しを持つ一枚の長尺面','上端に厚い水平の見切り、その直上の近い客席','左右端で前へ急に折れるパッドと手前の細い赤帯'])
    },
    sajik:{
      ...wall([17.45,17.38,17.31,17.25,17.18,16.97,16.77,16.56,16.36,16.02,15.68,15.33,14.99,14.51,14.04],1.26),
      wall:'#242932',trim:'#313941',track:'#954c3e',seat:['#2b393f','#2c373a','#434039'],
      ads:[[-.722,.187,'#843432',''],[-.319,.198,'#61332e',''],[.100,.202,'#873932','']],
      gallery:[1.26,2.64],galleryHalf:12,
      galleryAds:[[-.629,.151,'#31537a','',.04,.60],[-.313,.156,'#345946','',.04,.60],
        [.009,.157,'#683a56','',.04,.60],[-.307,.478,'#30435a','',.65,.96]],
      gates:[],row:{count:3,rise:.48,step:1.02,aisles:[]},net:{height:5.4,posts:[]},
      ref:still('2XKndE9kFmg','2026-09-20',[5,110,170,390],['最下段は両端まで張り出す三面','中段は左右とも一段引き、最上段は細い一本の見出し','看板の背は暗い奥行きで客席の露出が少ない'])
    },
    'incheon-landers':{
      ...wall([12.47,12.44,12.42,12.39,12.32,12.25,12.17,12.05,11.92,11.79,11.61,11.42,11.23,10.99,10.73],1.66),
      wall:'#272333',trim:'#55333b',track:'#a4544b',seat:['#692936','#51424a','#6b3941'],
      ads:[[-.296,.518,'#51566b','',.90,1.24]],
      gallery:[1.66,2.01],galleryHalf:12,
      galleryAds:[[-.728,.082,'#925338','',.04,.96],[-.555,.081,'#725334','',.04,.96],
        [-.382,.081,'#274974','',.04,.96],[-.207,.082,'#745129','',.04,.96],
        [-.032,.082,'#316054','',.04,.96],[.139,.079,'#41645a','',.04,.96]],
      gates:[],row:{count:5,rise:.42,step:1.03,aisles:[.075]},net:{height:4.7,posts:[]},
      ref:still('EUo44y4lEP0','2026-09-29',[160,80,120,140,150,180,400],['横長の一枚面を囲む厚い額縁と右端の立上り','上辺いっぱいの独立した六短冊','右寄りに階段が入り、最前列の前には水平手すり'])
    },
    'daegu-lions':{
      ...wall([18.03,18,18,18,18,18,18.06,18.11,18.11],1.80,'straight'),
      wall:'#353a3d',trim:'#344957',track:'#a65a49',seat:['#204b72','#357399','#236487'],
      ads:[[-.868,.119,'#85413b','',.65,.72],[.156,.307,'#214586','',.65,.72],
        [-.536,.295,'#383c40','',1.45,.39],[-.904,.081,'#324541','',1.18,.22],[.055,.145,'#503c4c','',1.18,.22]],
      gates:[],row:{count:5,rise:.44,step:1.00,aisles:[]},net:{height:5.4,posts:[]},
      ref:still('tGcH2bVVMFc','2026-11-01',[2,24,72,74],['折れの少ない平らな本塁側壁','下段は中央を抜いた左右二枠の表示を採用','その上に中央だけ高い三つの文字面、笠木の直上に客席'])
    },
    'gwangju-kia':{
      blankTrim:[0],
      ...wall([17.09,17.09,17.09,17.09,17.09,17.09,17.16,17.14,16.61,16.09,15.56,15.03,14.44],1.94,'facet'),
      // Real mode: retain the existing 11.70 m Aux scoreboard 02.
      cutouts:[[-6,6]],wall:'#652631',trim:'#973a49',track:'#9b7757',seat:['#782832','#68333a','#474448'],
      ads:[[0,.485,'#3a4257','',1.08,1.56]],
      gallery:[1.94,2.24],galleryHalf:7,
      galleryAds:[[0,.59,'#732334','',0,1]],
      gates:[],row:{count:3,rise:.45,step:1.14,aisles:[]},net:{height:5.2,posts:[]},
      ref:still('GBaADe_tbsA','2026-10-12',[12,14,70],['厚い笠木を水平に通した高い一枚の壁面','側部の太い縦パッドと暗い継ぎ目','中央の一体型大画面が背後を占め、観客はほぼ見切れる'])
    },
    'changwon-nc':{
      ...wall([15.82,15.75,15.69,15.5,15.3,14.94,14.6,14.15,13.61,12.94,12.23],1.30),
      wall:'#272f32',trim:'#3d4850',track:'#a27456',seat:['#2a4050','#28333e','#365668'],
      ads:[[-.549,.294,'#72283f','',.74,.91],[.112,.330,'#876532','',.74,.91]],
      gallery:[1.30,1.77],galleryHalf:9,
      galleryAds:[[-.724,.122,'#794250','',.04,.95],[-.471,.122,'#28597d','',.04,.95],
        [-.215,.126,'#396449','',.04,.95],[.046,.126,'#27618b','',.04,.95],[.309,.128,'#733e52','',.04,.95]],
      gates:[],row:{count:4,rise:.48,step:1.15,aisles:[]},net:{height:5.8,posts:[]},
      ref:still('ie97bXqdYEk','2026-09-17',[4,5,6,12,13,14,15,17],['手前には細い芯で離した大きな左右二面','水平見切りの上に独立した五つの小面','奥まったテーブル席と急に戻る両翼側の縁'])
    },
    'suwon-kt':{
      ...wall([16.85,16.83,16.76,16.65,16.53,16.34,16.09,15.79,15.45,15.05,14.59,14.08,13.5,12.84,12.1],1.80),
      // Real mode: retain the existing curved Aux scoreboard 03.
      cutouts:[[-4,4]],wall:'#39353f',trim:'#522830',track:'#a45646',seat:['#612732','#38353d','#702836'],
      ads:[[-.604,.266,'#385047','',.90,1.15],[.604,.266,'#364b69','',.90,1.15],
        [0,.282,'#3b4258','',.90,1.15]],
      gallery:[1.80,2.29],galleryHalf:13,
      galleryAds:[[-.742,.122,'#923037','',.05,.96],[-.474,.134,'#394b68','',.05,.96],
        [-.193,.135,'#294d78','',.05,.96],[.091,.137,'#803555','',.05,.96]],
      gates:[],row:{count:5,rise:.43,step:1.03,aisles:[-.614]},net:{height:5.4,posts:[]},
      ref:still('fVz0ehMFcqM','2026-09-26',[125,45,70,75,130],['下段は幅広の表示面、上辺にサイズの異なる四区画','最前列の低い反復する手すり','左右対称でない階段の切れ目と浅い円弧の足元'])
    },
    'daejeon-hanwha':{
      ...wall([18.37,18.37,18.37,18.37,18.37,18.37,18.37,18.45,18.11,17.69,17.26,16.84,16.38,15.38,14.38],1.55,'facet'),
      // Real mode: retain the new stadium's 13.02 m Aux scoreboard 02.
      cutouts:[[-7,7]],wall:'#24262e',trim:'#3a3633',track:'#91694f',seat:['#443336','#713527','#4a4040'],
      ads:[[0,.464,'#343963','',.83,1.20]],
      gallery:[1.55,2.47],galleryHalf:8,
      galleryAds:[[-.40,.096,'#535361','',.54,.98],[-.20,.096,'#83662e','',.54,.98],[0,.096,'#71403b','',.54,.98],
        [.20,.096,'#4e4361','',.54,.98],[.40,.096,'#753138','',.54,.98],
        [-.40,.096,'#364469','',.03,.48],[-.20,.096,'#795936','',.03,.48],[0,.096,'#654965','',.03,.48],
        [.20,.096,'#53513d','',.03,.48],[.40,.096,'#304768','',.03,.48]],
      gates:[[.615,.065,'door']],row:{count:5,rise:.45,step:1.02,aisles:[]},net:{height:5.2,posts:[]},
      ref:still('yqf3ZwZBNj8','2026-09-09',[20,18,22,24,40,122],['新球場の幅広い主面の上に小枠が二段','黒い側桟と右の壁に見える扉の輪郭','平面に近い中央から左右が斜めに後退し、客席は上端のすぐ背後'])
    }
  });
})();
