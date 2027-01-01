// CorpoLibero Golf PWA — 35 Golf Exercises, 6 Multi-Goals, 9 Complete Routines
export const CATEGORY_LABELS = {
      rotazione: 'Rotazione & Torace',
      anche: 'Anche & Bacino',
      core: 'Core & Stabilità',
      forza: 'Gambe & Equilibrio',
      polsi: 'Spalle & Polsi'
    };

    export const EXERCISES = [
      /* --- ROTAZIONE & TORACE --- */
      {
        id: 'standing_t_turn',
        name: 'Rotazione toracica in postura golf',
        category: 'rotazione',
        target: 'Torace, dissociazione spalle-bacino',
        cue: 'Mettiti nella posizione di address con le braccia incrociate sul petto. Ruota lentamente solo le spalle prima a destra e poi a sinistra tenendo il bacino il più fermo possibile.',
        golf: 'Migliora il giro delle spalle nel backswing e aiuta a mantenere la testa ferma sulla palla senza oscillazioni laterali.',
        breath: 'Inspira girando indietro, espira al centro',
        easy: 'Riduci l\'ampiezza concentrandoti sulla stabilità dei fianchi',
        lowImpact: true,
        standing: true,
        svgType: 'twist',
        defaultVideoId: 'UUf4lRUf1FY',
        videoAuthor: 'mygolfinstructor'
      },
      {
        id: 'open_book',
        name: 'Apertura a libro (Open Books)',
        category: 'rotazione',
        target: 'Colonna toracica, pettorali',
        cue: 'Sdraiato sul fianco con le ginocchia piegate a 90° unite a terra, apri il braccio superiore disegnando un semicerchio verso il lato opposto seguendo la mano con lo sguardo. Cambia lato a metà.',
        golf: 'Sblocca la parte alta della schiena per ottenere un backswing più ampio e naturale senza compensare con i lombari.',
        breath: 'Espira mentre apri il petto verso il pavimento',
        easy: 'Metti un cuscino sotto il ginocchio o ruota fino a dove non tiri',
        lowImpact: true,
        svgType: 'openbook',
        defaultVideoId: 'h6DUZA0iupM',
        videoAuthor: 'FitGolf'
      },
      {
        id: 'thread_needle',
        name: 'Infila l\'ago (Thread the Needle)',
        category: 'rotazione',
        target: 'Torace, spalle, parte dorsale',
        cue: 'A quattro zampe, infila il braccio destro sotto il busto avvicinando la spalla a terra, poi riaprilo lentamente verso il soffitto. Ripeti e cambia lato a metà tempo.',
        golf: 'Scioglie le tensioni tra le scapole e aumenta la rotazione interna/esterna del busto nello swing.',
        breath: 'Espira entrando sotto, inspira aprendo in alto',
        easy: 'Non appoggiare la testa a terra, riduci la rotazione',
        lowImpact: true,
        svgType: 'catcow',
        defaultVideoId: 'SkQhKf74nZk',
        videoAuthor: 'Hinge Health'
      },
      {
        id: 'cat_cow',
        name: 'Gatto-Mucca',
        category: 'rotazione',
        target: 'Tutta la colonna vertebrale',
        cue: 'A quattro zampe, alterna dolcemente l\'inarcamento della schiena guardando avanti (Mucca) e la curvatura verso l\'alto guardando l\'ombelico (Gatto).',
        golf: 'Mantiene elastica la colonna vertebrale e riduce la rigidità lombare causata dalla postura inclinata dello swing.',
        breath: 'Inspira inarcando, espira curvando',
        easy: 'Movimento piccolo e fluido senza mai forzare il collo',
        lowImpact: true,
        svgType: 'catcow',
        defaultVideoId: 'vuyUwtHl694',
        videoAuthor: 'California Department of Public Health'
      },
      {
        id: 'lunge_twist',
        name: 'Affondo con torsione toracica',
        category: 'rotazione',
        target: 'Flessori anca, torace, equilibrio',
        cue: 'Fai un passo indietro in affondo morbido e ruota il busto verso la gamba davanti aprendo le braccia o portando le mani dietro la nuca. Torna e alterna lato.',
        golf: 'Combina mobilità delle anche e rotazione toracica nello stesso gesto atletico della transizione nello swing.',
        breath: 'Espira mentre ruoti il petto verso il ginocchio avanti',
        easy: 'Fai un passo più corto o appoggia il ginocchio posteriore a terra',
        lowImpact: true,
        standing: true,
        svgType: 'lunge',
        defaultVideoId: 'LrIE5onzj68',
        videoAuthor: 'STRONG ATHLETE'
      },
      {
        id: 'spinal_twist',
        name: 'Torsione spinale da sdraiato',
        category: 'rotazione',
        target: 'Zona lombare, torace, glutei',
        cue: 'Supino, porta le ginocchia piegate verso destra mantenendo le spalle pesanti a terra e lo sguardo a sinistra. Respira lento e cambia lato a metà.',
        golf: 'Perfetta dopo le 18 buche per decomprimere la bassa schiena e restituire simmetria ai due lati del corpo.',
        breath: 'Espirazioni lunghe per rilassare i fianchi',
        easy: 'Appoggia un cuscino sotto le ginocchia piegate',
        lowImpact: true,
        svgType: 'twist_floor',
        defaultVideoId: 'hZduN8rruKM',
        videoAuthor: 'YogaRenew'
      },

      /* --- ANCHE & BACINO --- */
      {
        id: 'pelvic_tilt',
        name: 'Bascula del bacino in postura golf',
        category: 'anche',
        target: 'Bacino, controllo lombare, addome',
        cue: 'In piedi nella postura di address con le ginocchia morbide e mani sui fianchi, alterna il bacino in avanti (schiena piatta) e indietro (leggero arco), trovando la posizione neutra.',
        golf: 'Esercizio chiave per evitare l\'early extension (alzare il bacino verso la palla) e proteggere la zona lombare durante l\'impatto.',
        breath: 'Espira appiattendo la zona lombare, inspira rilasciando',
        easy: 'Eseguilo appoggiando la schiena al muro per sentire meglio il movimento',
        lowImpact: true,
        standing: true,
        svgType: 'pelvic',
        defaultVideoId: 'SU-MQnnP4Ts',
        videoAuthor: 'TPI - Titleist Performance Institute'
      },
      {
        id: 'hip_9090',
        name: 'Passaggi anca 90/90',
        category: 'anche',
        target: 'Rotazione interna ed esterna delle anche',
        cue: 'Seduto a terra con entrambe le ginocchia piegate a 90°, ruota lentamente le gambe da un lato all\'altro tenendo il petto alto.',
        golf: 'Le anche mobili permettono di caricare il peso nel backswing e liberare il follow-through senza girare il ginocchio o la schiena.',
        breath: 'Respiro lento mentre accompagni le ginocchia',
        easy: 'Appoggia le mani dietro la schiena per sostenerti meglio',
        lowImpact: true,
        svgType: 'hip90',
        defaultVideoId: 'm51AZSXMvEA',
        videoAuthor: 'The Active Life'
      },
      {
        id: 'figure_four',
        name: 'Allungamento Figura 4 (glutei)',
        category: 'anche',
        target: 'Glutei, piriforme, anca esterna',
        cue: 'Sdraiato supino, appoggia la caviglia destra sul ginocchio sinistro e avvicina dolcemente la coscia sinistra al petto. Cambia lato a metà tempo.',
        golf: 'Libera la rigidità dei glutei e migliora la rotazione delle anche, alleviando anche i fastidi al nervo sciatico post-giro.',
        breath: 'Inspira profondo, espira lasciando cedere l\'anca',
        easy: 'Tieni il piede sinistro fermo a terra e spingi solo leggermente il ginocchio destro',
        lowImpact: true,
        svgType: 'bridge',
        defaultVideoId: '2VE_NLcNMvQ',
        videoAuthor: 'AskDoctorJo'
      },
      {
        id: 'hip_circles',
        name: 'Aperture dinamiche dell\'anca',
        category: 'anche',
        target: 'Flessori anca, equilibrio in piedi',
        cue: 'In piedi, solleva un ginocchio avanti, aprilo lateralmente descrivendo un cerchio ampio e riappoggia il piede. Alterna gamba destra e sinistra.',
        golf: 'Ideale prima del tee della 1 per "lubrificare" le articolazioni dell\'anca senza bisogno di sdraiarsi.',
        breath: 'Respirazione naturale e controllata',
        easy: 'Sfiora un muro o una sedia con una mano per l\'equilibrio',
        lowImpact: true,
        standing: true,
        svgType: 'bob_stand',
        defaultVideoId: 'JYqLwajOGjI',
        videoAuthor: 'Runna'
      },
      {
        id: 'child_pose',
        name: 'Posizione del bambino laterale',
        category: 'anche',
        target: 'Schiena bassa, gran dorsale, spalle',
        cue: 'In ginocchio, glutei sui talloni e braccia lunghe avanti. Sposta leggermente entrambe le mani prima verso destra e poi verso sinistra per allungare i fianchi.',
        golf: 'Allunga il gran dorsale (essenziale per l\'estensione delle braccia nello swing) e scarica la pressione lombare.',
        breath: 'Respiri ampi espandendo le costole laterali',
        easy: 'Tieni le mani al centro con ginocchia più larghe',
        lowImpact: true,
        svgType: 'childpose',
        defaultVideoId: 'YTAwpiX2Dsg',
        videoAuthor: 'Power Plant Gym'
      },

      /* --- CORE & STABILITÀ --- */
      {
        id: 'dead_bug',
        name: 'Dead Bug',
        category: 'core',
        target: 'Core profondo, stabilità lombare',
        cue: 'Supino, braccia al soffitto e ginocchia a 90°. Allunga lentamente braccio destro e gamba sinistra tenendo la bassa schiena ben aderente a terra.',
        golf: 'Costruisce il "pilastro" addominale che trasferisce la forza dalle gambe al bastone senza far collassare la postura.',
        breath: 'Espira mentre stendi gli arti, inspira tornando',
        easy: 'Stendi solo una gamba alla volta tenendo le braccia ferme',
        lowImpact: true,
        svgType: 'deadbug',
        defaultVideoId: 'bxn9FBrt4-A',
        videoAuthor: 'National Academy of Sports Medicine (NASM)'
      },
      {
        id: 'bird_dog',
        name: 'Bird-Dog',
        category: 'core',
        target: 'Core posteriore, glutei, coordinazione',
        cue: 'A quattro zampe, allunga simultaneamente braccio destro e gamba sinistra in linea orizzontale senza ruotare il bacino. Fermati 1 secondo e cambia lato.',
        golf: 'Insegna al corpo a muovere braccia e gambe opposte mantenendo stabile il tronco: il cuore del ritmo nello swing.',
        breath: 'Espira allungando, inspira rientrando',
        easy: 'Stendi solo la gamba mantenendo entrambe le mani a terra',
        lowImpact: true,
        svgType: 'birddog',
        defaultVideoId: 'xEDnlOxeJH4',
        videoAuthor: 'Hinge Health'
      },
      {
        id: 'side_plank',
        name: 'Plank laterale (cambio a metà)',
        category: 'core',
        target: 'Obliqui, gluteo medio, stabilità laterale',
        cue: 'Sul fianco con il gomito sotto la spalla, solleva i fianchi creando una linea dritta dalla testa ai piedi. A metà tempo cambia lato.',
        golf: 'Rinforza gli obliqui e il lato esterno del bacino, prevenendo gli sbandamenti laterali (sway e slide).',
        breath: 'Respiro corto ma fluido, non trattenere il fiato',
        easy: 'Piega il ginocchio inferiore appoggiandolo a terra',
        lowImpact: true,
        svgType: 'plank',
        defaultVideoId: 'iNbH7_edNI8',
        videoAuthor: 'Runna'
      },
      {
        id: 'shoulder_taps',
        name: 'Plank con tocco spalle',
        category: 'core',
        target: 'Anti-rotazione, spalle, addome',
        cue: 'In plank sulle mani con i piedi un po\' larghi, stacca una mano per toccare la spalla opposta mantenendo i fianchi completamente immobili.',
        golf: 'Allena la stabilità anti-rotazionale e il controllo del tronco nel momento di massima velocità all\'impatto.',
        breath: 'Espira ad ogni tocco di spalla',
        easy: 'Eseguilo appoggiando le ginocchia a terra',
        lowImpact: true,
        svgType: 'pushup',
        defaultVideoId: 'gKA5LBy7WAI',
        videoAuthor: 'Wellen'
      },
      {
        id: 'russian_twist',
        name: 'Torsioni da seduto lente',
        category: 'core',
        target: 'Obliqui, controllo rotazionale',
        cue: 'Seduto con ginocchia piegate e talloni a terra, inclina leggermente indietro la schiena dritta e ruota lentamente petto e spalle da destra a sinistra.',
        golf: 'Simula l\'attivazione degli obliqui in downswing: velocità controllata, schiena dritta e sguardo sulle mani.',
        breath: 'Espira su ogni torsione laterale',
        easy: 'Tieni il busto più verticale e riduci la rotazione',
        lowImpact: true,
        svgType: 'crunch',
        defaultVideoId: 'IJDOoVyVjhc',
        videoAuthor: 'Runna'
      },
      {
        id: 'bicycle_crunch',
        name: 'Crunch bicicletta controllato',
        category: 'core',
        target: 'Obliqui, catena crociata',
        cue: 'Supino, mani leggere dietro la testa. Avvicina lentamente la spalla destra verso il ginocchio sinistro distendendo l\'altra gamba, con pausa di 1 secondo.',
        golf: 'Attiva le catene muscolari diagonali che collegano l\'anca al torace opposto generando potenza nello swing.',
        breath: 'Espira ad ogni incrocio spalla-ginocchio',
        easy: 'Tieni un piede fermo a terra tra una ripetizione e l\'altra',
        lowImpact: true,
        svgType: 'crunch',
        defaultVideoId: 'eqg47ZuGZXQ',
        videoAuthor: 'UCLA Health'
      },

      /* --- GAMBE & EQUILIBRIO --- */
      {
        id: 'single_leg_hinge',
        name: 'Stacco monopodalico a corpo libero',
        category: 'forza',
        target: 'Femorali, glutei, caviglie, equilibrio',
        cue: 'In equilibrio su una gamba leggermente piegata, porta il busto avanti mentre stendi l\'altra gamba indietro mantenendo la schiena dritta. Torna su e cambia lato a metà.',
        golf: 'Sviluppa forza nei glutei e stabilità su un singolo appoggio, fondamentali per la spinta da terra e un finish in equilibrio.',
        breath: 'Inspira inclinandoti, espira risalendo',
        easy: 'Sfiora terra con la punta del piede posteriore o appoggia una mano al muro',
        lowImpact: true,
        standing: true,
        svgType: 'hinge',
        defaultVideoId: 'DPFnfAUCvTA',
        videoAuthor: 'Horton Barbell'
      },
      {
        id: 'stork_turn',
        name: 'Equilibrio cicogna con torsione',
        category: 'forza',
        target: 'Propriocezione, gluteo medio, dissociazione',
        cue: 'Stai in piedi su una gamba con l\'altra piegata vicino al polpaccio. Ruota lentamente il bacino e il busto da un lato all\'altro senza appoggiare il piede. Cambia gamba a metà.',
        golf: 'Classico esercizio dei programmi pro-golf: migliora immediatamente l\'equilibrio al termine del follow-through.',
        breath: 'Respiro calmo per stabilizzare il centro',
        easy: 'Tieni il piede libero appena sollevato vicino alla caviglia',
        lowImpact: true,
        standing: true,
        svgType: 'twist',
        defaultVideoId: '0j3oUwI59e8',
        videoAuthor: 'Aussie Golf Pros'
      },
      {
        id: 'glute_bridge_single',
        name: 'Ponte glutei (singolo o doppio)',
        category: 'forza',
        target: 'Glutei, catena posteriore',
        cue: 'Supino, ginocchia piegate. Spingi forte dai talloni e solleva il bacino stringendo i glutei. Per più intensità stendi una gamba cambiando lato a metà tempo.',
        golf: 'I glutei forti sono il vero "motore" dello swing: stabilizzano il bacino e aggiungono metri senza sforzare la schiena.',
        breath: 'Espira salendo, inspira scendendo',
        easy: 'Mantieni entrambi i piedi ben appoggiati a terra',
        lowImpact: true,
        svgType: 'bridge',
        defaultVideoId: 'OUgsJ8-Vi0E',
        videoAuthor: 'Airrosti Rehab Centers'
      },
      {
        id: 'squat',
        name: 'Squat controllato',
        category: 'forza',
        target: 'Quadricipiti, glutei, forza d\'appoggio',
        cue: 'Piedi larghi quanto le spalle, scendi spingendo i fianchi indietro con la schiena neutra. Risali con ritmo fluido spingendo bene l\'intero piede a terra.',
        golf: 'Costruisce la base solida nelle gambe per usare la forza del terreno (ground force) e arrivare fresco alle ultime buche.',
        breath: 'Inspira scendendo, espira risalendo',
        easy: 'Scendi di meno o esegui sedendoti e rialzandoti',
        lowImpact: true,
        standing: true,
        svgType: 'squat',
        defaultVideoId: 'P-yaD24bUE8',
        videoAuthor: 'Runna'
      },
      {
        id: 'calf_raise',
        name: 'Sollevamenti sui polpacci',
        category: 'forza',
        target: 'Polpacci, caviglie, camminata sul percorso',
        cue: 'In piedi, sali sulle punte controllando bene la salita, pausa di un istante e scendi piano fino a terra.',
        golf: 'Rinforza piedi e caviglie per mantenere il peso stabile nello swing e camminare 18 buche con meno fatica.',
        breath: 'Espira salendo, inspira scendendo',
        easy: 'Usa una parete come leggero sostegno di equilibrio',
        lowImpact: true,
        standing: true,
        svgType: 'bob_stand',
        defaultVideoId: 'k8ipHzKeAkQ',
        videoAuthor: 'Children\'s Hospital Colorado'
      },

      /* --- SPALLE & POLSI --- */
      {
        id: 'wall_angels',
        name: 'Angeli al muro (Wall Angels)',
        category: 'polsi',
        target: 'Scapole, pettorali, postura alta',
        cue: 'Schiena e nuca appoggiate al muro, gomiti piegati a "W". Fai scorrere lentamente braccia e polsi verso l\'alto formando una "Y" senza staccare la bassa schiena.',
        golf: 'Apre il petto e migliora la mobilità delle spalle per alzare il bastone in piano senza piegare troppo il braccio sinistro.',
        breath: 'Espira salendo, inspira tornando a W',
        easy: 'Avanza leggermente i piedi dal muro per stare comodo',
        lowImpact: true,
        standing: true,
        svgType: 'wallangel',
        defaultVideoId: 'cvx06snMQ3A',
        videoAuthor: 'Rehab My Patient'
      },
      {
        id: 'wrist_mobility',
        name: 'Mobilità polsi e avambracci',
        category: 'polsi',
        target: 'Polsi, flessori ed estensori avambraccio',
        cue: 'Intreccia le dita e fai rotazioni ampie e lente dei polsi nei due sensi. Negli ultimi 15s stendi un braccio avanti e tira dolcemente le dita prima su e poi giù.',
        golf: 'Fondamentale per fluidificare il release (hinge) dei polsi e prevenire il gomito del golfista o tendiniti da grip.',
        breath: 'Respirazione lenta e spalle rilassate',
        easy: 'Tira le dita con delicatezza senza mai arrivare al dolore',
        lowImpact: true,
        standing: true,
        svgType: 'wrist',
        defaultVideoId: 'CzT3oE7DgWM',
        videoAuthor: 'AskDoctorJo'
      },
      {
        id: 'superman_ytw',
        name: 'Superman Y-T-W a terra',
        category: 'polsi',
        target: 'Trapezio medio/basso, romboidi, lombi',
        cue: 'A pancia in giù con la fronte vicina al tappetino, solleva leggermente le braccia formando prima una Y, poi una T e poi una W stringendo le scapole.',
        golf: 'Rinforza la parte alta della schiena evitando la classica postura ingobbita (C-posture) all\'address.',
        breath: 'Espira sollevando le scapole, inspira rilasciando',
        easy: 'Tieni il petto appoggiato a terra e muovi solo le braccia',
        lowImpact: true,
        svgType: 'superman',
        defaultVideoId: 'QdGTI4Lshg4',
        videoAuthor: 'The Active Life'
      },
      {
        id: 'pushup',
        name: 'Piegamenti controllati',
        category: 'polsi',
        target: 'Petto, spalle, braccia, core',
        cue: 'Corpo in linea retta, gomiti a circa 45° dal busto. Scendi lentamente verso il pavimento e spingi forte mantenendo l\'addome attivo.',
        golf: 'Aumenta stabilità e forza nella parte superiore per controllare meglio la faccia del bastone attraverso l\'impatto.',
        breath: 'Inspira scendendo, espira spingendo su',
        easy: 'Appoggia le ginocchia a terra oppure esegui contro il muro',
        lowImpact: true,
        svgType: 'pushup',
        defaultVideoId: 'IODxDxX7oi4',
        videoAuthor: 'Calisthenicmovement'
      },
      {
        id: 'breathing',
        name: 'Respirazione pre-tiro (4-6)',
        category: 'polsi',
        target: 'Calma mentale, controllo tensione',
        cue: 'Spalle basse e mascella morbida. Inspira dal naso per 4 secondi gonfiando la pancia, espira lentamente dalla bocca per 6 secondi rilasciando il grip mentale.',
        golf: 'Abbassa la tensione su braccia e spalle prima di un colpo importante e favorisce un ritmo dello swing più fluido.',
        breath: '4s inspira · 6s espira',
        easy: 'Adatta il ritmo al tuo respiro naturale senza sforzo',
        lowImpact: true,
        standing: true,
        svgType: 'breathe',
        defaultVideoId: 'NlAXoeJlOpQ',
        videoAuthor: 'Pocket Breath Coach - Luke Horton'
      },

      /* --- NUOVI: ELASTICITÀ TRONCO, COLLO, GRIP & DISTANZA ESPLOSIVA --- */
      {
        id: 'side_reach',
        name: 'Allungamento laterale del tronco',
        category: 'rotazione',
        target: 'Obliqui, quadrato dei lombi, dorsali',
        cue: 'In piedi con piedi larghi quanto le spalle, porta il braccio destro alto sopra la testa e fletti dolcemente il tronco verso sinistra mantenendo i fianchi fermi. Cambia lato a metà tempo.',
        golf: 'Migliora l\'elasticità laterale del tronco necessaria per mantenere la corretta side-bend all\'impatto senza bloccare le braccia.',
        breath: 'Inspira allungandoti verso l\'alto, espira flettendo di lato',
        easy: 'Tieni la mano opposta sul fianco come supporto e riduci l\'inclinazione',
        lowImpact: true,
        standing: true,
        svgType: 'twist',
        defaultVideoId: 'wY9nQ-yfRwo',
        videoAuthor: 'Runna'
      },
      {
        id: 'scorpion_stretch',
        name: 'Scorpione a terra (torsione anca)',
        category: 'rotazione',
        target: 'Catena anteriore, flessori anca, tronco',
        cue: 'Sdraiato a pancia in giù con braccia aperte a "T", solleva il piede destro e portalo dolcemente oltre la gamba sinistra cercando di avvicinarlo al pavimento mentre tieni la spalla destra a terra. Cambia lato a metà.',
        golf: 'Crea una grande elasticità diagonale tra spalla e anca opposta, liberando il fattore X (X-factor) nel backswing.',
        breath: 'Espira lentamente ad ogni apertura dell\'anca',
        easy: 'Piega il ginocchio di più e fermati appena senti tensione dolce',
        lowImpact: true,
        svgType: 'twist_floor',
        defaultVideoId: 'kE41NgCDjpE',
        videoAuthor: 'Sports Chiropractic'
      },
      {
        id: 'neck_rotation',
        name: 'Mobilità cervicale indipendente',
        category: 'rotazione',
        target: 'Collo, trapezio alto, controllo sguardo',
        cue: 'In piedi o seduto dritto con spalle basse, ruota lentamente la testa verso destra e poi verso sinistra mantenendo il mento orizzontale e il torace immobile.',
        golf: 'Ti permette di tenere gli occhi fermi sulla palla mentre le spalle girano di 90° nel backswing senza irrigidire la nuca.',
        breath: 'Respiro nasale lento e costante',
        easy: 'Fai una pausa di 1 secondo al centro prima di cambiare direzione',
        lowImpact: true,
        standing: true,
        svgType: 'bob_stand',
        defaultVideoId: 'dCdK822nH7E',
        videoAuthor: 'Dr. Kristie Ennis'
      },
      {
        id: 'grip_endurance',
        name: 'Forza grip e aperture rapide mani',
        category: 'polsi',
        target: 'Avambracci, presa, prevenzione gomito',
        cue: 'Braccia tese avanti all\'altezza delle spalle: chiudi i pugni stringendo con controllo per 1 secondo, poi apri completamente tutte le dita velocemente.',
        golf: 'Equilibra i muscoli che chiudono la mano sul grip con gli estensori esterni, prevenendo affaticamento e gomito del golfista.',
        breath: 'Respiro regolare mantenendo le spalle basse',
        easy: 'Piega leggermente i gomiti tenendo gli avambracci comodi',
        lowImpact: true,
        standing: true,
        svgType: 'wrist',
        defaultVideoId: 'CLjtSyuE11I',
        videoAuthor: 'Dr Levi Harrison'
      },
      {
        id: 'speed_swings',
        name: 'Swing a vuoto veloci (destra e sinistra)',
        category: 'rotazione',
        target: 'Velocità neurale, ritmo, simmetria tronco',
        cue: 'In postura golf con braccia unite davanti al petto (senza bastone), esegui swing rapidi e fluidi. A metà tempo inverti il lato e fai swing da mancino/destro opposto.',
        golf: 'L\'allenamento bilaterale sblocca la velocità di rotazione neurale e riequilibra la colonna sollecitata sempre sullo stesso lato.',
        breath: 'Espira con energia nel momento dell\'impatto immaginario',
        easy: 'Mantieni i piedi ben saldi e riduci la velocità fino a trovare fluidità',
        repsHint: '6–8 swing rapidi per lato con pieno controllo finale',
        lowImpact: true,
        standing: true,
        explosive: true,
        svgType: 'twist',
        defaultVideoId: 'zIfEgvQJL4k',
        videoAuthor: 'Coach Lockey'
      },
      {
        id: 'jump_squat',
        name: 'Squat esplosivo (forza verticale)',
        category: 'forza',
        target: 'Esplosività gambe, spinta da terra',
        cue: 'Scendi in mezzo squat rapido e risali spingendo il pavimento per un piccolo salto verticale. Atterra morbidamente sull\'avampiede e fermati un attimo prima del salto successivo.',
        golf: 'Allena la ground reaction force verticale, uno dei principali fattori che permettono di allungare la distanza del drive.',
        breath: 'Inspira scendendo, espira spingendo in alto',
        easy: 'Esegui uno squat veloce salendo con forza sulle punte senza staccare i piedi',
        repsHint: '6–8 ripetizioni esplosive di qualità (pausa breve tra una e l\'altra)',
        lowImpact: false,
        standing: true,
        explosive: true,
        svgType: 'squat',
        defaultVideoId: 'Azl5tkCzDcc',
        videoAuthor: 'LivestrongWoman'
      },
      {
        id: 'skater_hops',
        name: 'Skater laterali controllati',
        category: 'forza',
        target: 'Potenza laterale anche, gluteo medio, equilibrio',
        cue: 'Spingi lateralmente dal piede destro verso sinistra atterrando morbido sul piede sinistro e mantenendo l\'equilibrio per 1 secondo, poi inverti. Più stabilità che frenesia.',
        golf: 'Replica esattamente il trasferimento laterale del peso dal piede posteriore a quello anteriore in downswing.',
        breath: 'Espira nella spinta laterale',
        easy: 'Fai un passo laterale deciso senza saltare, fermandoti in equilibrio',
        repsHint: '5–6 spinte controllate per lato',
        lowImpact: false,
        standing: true,
        explosive: true,
        svgType: 'lunge',
        defaultVideoId: 'gS4F_YrwZVs',
        videoAuthor: 'Mike Dewar | J2FIT Strength & Conditioning'
      },
      {
        id: 'split_drive',
        name: 'Affondo con spinta ginocchio',
        category: 'forza',
        target: 'Transizione esplosiva, glutei, addome',
        cue: 'Parti in affondo indietro e risali spingendo con decisione dalla gamba anteriore portando il ginocchio posteriore su verso il petto. Cambia lato a metà tempo.',
        golf: 'Sviluppa coordinazione esplosiva tra spinta delle gambe e stabilità verticale del tronco nel passaggio all\'impatto.',
        breath: 'Espira quando porti il ginocchio verso l\'alto',
        easy: 'Riappoggia il piede di lato in piedi senza spinta rapida',
        repsHint: '6–8 spinte per gamba',
        lowImpact: true,
        standing: true,
        explosive: true,
        svgType: 'lunge',
        defaultVideoId: 'GBX5ce_EcXM',
        videoAuthor: 'Advantage Physiotherapy Ltd'
      },
      {
        id: 'hamstring_fold',
        name: 'Allungamento femorali e schiena',
        category: 'anche',
        target: 'Femorali, polpacci, bassa schiena, collo',
        cue: 'In piedi con piedi larghi quanto le anche e ginocchia morbide, fletti lentamente il busto avanti lasciando cadere braccia e testa. Respira profondo e risali una vertebra alla volta.',
        golf: 'Scioglie tutta la catena posteriore dopo squat, affondi e camminata sul percorso, proteggendo i lombi.',
        breath: 'Espira lasciando cadere il peso verso terra',
        easy: 'Appoggia le mani sulle tibie o sulle cosce senza forzare',
        lowImpact: true,
        standing: true,
        svgType: 'forward_fold'
      },
      {
        id: 'quad_stretch',
        name: 'Allungamento quadricipiti in piedi',
        category: 'anche',
        target: 'Quadricipiti, flessori d\'anca, equilibrio',
        cue: 'In piedi in equilibrio, porta il tallone verso il gluteo afferrando la caviglia e tenendo le ginocchia vicine e il bacino neutro. Cambia gamba a metà tempo.',
        golf: 'Riduce la tensione anteriore su cosce e anche aiutando a mantenere una postura sciolta ed eretta.',
        breath: 'Respira lento mantenendo spalle rilassate',
        easy: 'Appoggia una mano al muro o a una sedia per stabilità',
        lowImpact: true,
        standing: true,
        svgType: 'quad_stretch'
      }
    ];

    export const EX_MAP = Object.fromEntries(EXERCISES.map(e => [e.id, e]));

    /* =====================================================================
       DATA: 9 Complete Golf-Specific Home Routines
       ===================================================================== */
    export const GOLF_GOALS = [
      { id: 'rotazione',  label: 'Elasticità tronco & Backswing', short: 'Tronco',      desc: 'Più elasticità in torace, spalle e anche per un giro ampio.' },
      { id: 'distanza',   label: 'Distanza & Potenza',            short: 'Distanza',    desc: 'Forza esplosiva da terra e core per drive più lunghi.' },
      { id: 'stabilita',  label: 'Stabilità & Equilibrio',        short: 'Equilibrio',  desc: 'Meno oscillazioni e finish solido su un piede.' },
      { id: 'schiena',    label: 'Schiena, spalle & polsi',       short: 'Prevenzione', desc: 'Protegge lombi, collo, postura e presa dal dolore.' },
      { id: 'resistenza', label: 'Energia per 18 buche',          short: '18 buche',    desc: 'Gambe fresche e recupero leggero fino alla fine.' },
      { id: 'pregiro',    label: 'Routine rapida pre-giro',       short: 'Pre-giro',    desc: 'Attivazione veloce tutta in piedi prima del tee.' }
    ];
    export const GOAL_MAP = Object.fromEntries(GOLF_GOALS.map(g => [g.id, g]));

    export const PROGRESSION_LEVELS = [
      {
        level: 1,
        name: 'Fondamenta',
        desc: 'Costruisci tecnica, mobilità e ritmo costante su 4 settimane.',
        bonusRounds: 0,
        weeks: [
          { week: 1, label: 'Sett. 1 · Adattamento', work: 40, rest: 16 },
          { week: 2, label: 'Sett. 2 · Volume',      work: 45, rest: 16 },
          { week: 3, label: 'Sett. 3 · Resistenza',  work: 50, rest: 15 },
          { week: 4, label: 'Sett. 4 · Picco',       work: 55, rest: 15 }
        ]
      },
      {
        level: 2,
        name: 'Progressione',
        desc: 'Aggiunge un giro extra e più carico su tronco, core e gambe.',
        bonusRounds: 1,
        weeks: [
          { week: 1, label: 'Sett. 1 · Nuovo livello', work: 45, rest: 15 },
          { week: 2, label: 'Sett. 2 · Carico',        work: 50, rest: 15 },
          { week: 3, label: 'Sett. 3 · Intensità',     work: 55, rest: 14 },
          { week: 4, label: 'Sett. 4 · Picco',         work: 60, rest: 14 }
        ]
      },
      {
        level: 3,
        name: 'Performance',
        desc: 'Lavoro intenso e recuperi più compatti per forza e velocità.',
        bonusRounds: 1,
        weeks: [
          { week: 1, label: 'Sett. 1 · Nuovo livello', work: 50, rest: 14 },
          { week: 2, label: 'Sett. 2 · Spinta',        work: 55, rest: 13 },
          { week: 3, label: 'Sett. 3 · Potenza',       work: 60, rest: 13 },
          { week: 4, label: 'Sett. 4 · Picco',         work: 65, rest: 12 }
        ]
      },
      {
        level: 4,
        name: 'Pro Tour',
        desc: 'Massima durata, +2 giri e condizionamento completo da gara.',
        bonusRounds: 2,
        weeks: [
          { week: 1, label: 'Sett. 1 · Nuovo livello', work: 55, rest: 13 },
          { week: 2, label: 'Sett. 2 · Resistenza',    work: 60, rest: 12 },
          { week: 3, label: 'Sett. 3 · Elite',         work: 65, rest: 12 },
          { week: 4, label: 'Sett. 4 · Picco Tour',    work: 70, rest: 12 }
        ]
      }
    ];

    export const DEFAULT_ROUTINES = [
      {
        id: 'golf_pregiro',
        title: 'Riscaldamento Pre-Giro (in piedi)',
        description: 'Tutto in piedi, zero tappetino: attivazione completa prima di andare al campo pratica o sul tee della 1.',
        tag: 'Pre-giro',
        category: 'pregiro',
        goals: ['pregiro', 'rotazione', 'schiena'],
        effortType: 'mobilita',
        level: 'Tutti i livelli',
        defaultRounds: 1,
        workOverride: 40,
        restOverride: 10,
        skipWarmup: true,
        exercises: ['breathing', 'wrist_mobility', 'pelvic_tilt', 'standing_t_turn', 'hip_circles', 'lunge_twist', 'single_leg_hinge', 'speed_swings']
      },
      {
        id: 'golf_warmup_daily',
        title: 'Riscaldamento Attivo (3–4 min)',
        description: 'Preparazione articolare rapida prima di ogni sessione: collo, polsi, bacino, torace e anche.',
        tag: 'Riscaldamento',
        category: 'pregiro',
        goals: ['pregiro', 'rotazione', 'schiena'],
        effortType: 'mobilita',
        level: 'Tutti i livelli',
        defaultRounds: 1,
        workOverride: 30,
        restOverride: 10,
        isWarmup: true,
        skipWarmup: true,
        exercises: ['neck_rotation', 'wrist_mobility', 'pelvic_tilt', 'standing_t_turn', 'hip_circles']
      },
      {
        id: 'golf_rotazione',
        title: 'Rotazione & Backswing Fluido',
        description: 'Sessione completa per sbloccare torace, spalle, obliqui e anche per un giro ampio senza compensare con i lombi.',
        tag: 'Rotazione & Backswing',
        category: 'rotazione',
        goals: ['rotazione', 'schiena'],
        effortType: 'mobilita',
        level: 'Tutti i livelli',
        defaultRounds: 2,
        exercises: ['cat_cow', 'thread_needle', 'open_book', 'wall_angels', 'hip_9090', 'lunge_twist', 'side_reach', 'scorpion_stretch']
      },
      {
        id: 'golf_core_potenza',
        title: 'Potenza Rotazionale & Core',
        description: 'Costruisci un centro di ferro e anti-rotazionale per trasferire più energia al bastone e tenere la postura.',
        tag: 'Core & Potenza',
        category: 'core',
        goals: ['distanza', 'stabilita', 'schiena'],
        effortType: 'forza',
        level: 'Intermedio',
        defaultRounds: 2,
        exercises: ['dead_bug', 'bird_dog', 'side_plank', 'shoulder_taps', 'russian_twist', 'bicycle_crunch', 'superman_ytw', 'pushup']
      },
      {
        id: 'golf_equilibrio_spinta',
        title: 'Spinta da Terra & Equilibrio',
        description: 'Glutei potenti, gambe esplosive e appoggio monopodalico solido per un impatto pulito e un finish stabile.',
        tag: 'Gambe & Equilibrio',
        category: 'forza',
        goals: ['distanza', 'stabilita', 'resistenza'],
        effortType: 'forza',
        level: 'Intermedio',
        defaultRounds: 2,
        exercises: ['squat', 'single_leg_hinge', 'glute_bridge_single', 'lunge_twist', 'stork_turn', 'calf_raise', 'split_drive', 'skater_hops']
      },
      {
        id: 'golf_resistenza_gambe',
        title: 'Resistenza per 18 Buche (in piedi)',
        description: 'Circuito completo in piedi per gambe fresche, spinta costante e lucidità fino alla buca 18.',
        tag: 'Gambe & Equilibrio',
        category: 'forza',
        goals: ['resistenza', 'stabilita', 'pregiro'],
        effortType: 'forza',
        level: 'Tutti i livelli',
        defaultRounds: 2,
        exercises: ['squat', 'lunge_twist', 'single_leg_hinge', 'calf_raise', 'stork_turn', 'pelvic_tilt', 'split_drive', 'speed_swings']
      },
      {
        id: 'golf_schiena_gomiti',
        title: 'Salute Schiena, Spalle & Polsi',
        description: 'Lavoro completo di prevenzione contro lombalgia post-giro, postura curva (C-posture) e fastidi a polsi e presa.',
        tag: 'Schiena & Recupero',
        category: 'prevenzione',
        goals: ['schiena', 'rotazione'],
        effortType: 'mobilita',
        level: 'Principiante',
        defaultRounds: 2,
        exercises: ['wrist_mobility', 'grip_endurance', 'neck_rotation', 'pelvic_tilt', 'wall_angels', 'superman_ytw', 'glute_bridge_single', 'figure_four', 'spinal_twist']
      },
      {
        id: 'golf_elasticita_tronco',
        title: 'Elasticità Profonda del Tronco',
        description: 'Sequenza lunga per allungare obliqui, colonna dorsale, fianchi, catena posteriore e collo senza tensioni.',
        tag: 'Rotazione & Backswing',
        category: 'rotazione',
        goals: ['rotazione', 'schiena'],
        effortType: 'mobilita',
        level: 'Tutti i livelli',
        defaultRounds: 2,
        exercises: ['cat_cow', 'side_reach', 'open_book', 'thread_needle', 'scorpion_stretch', 'hip_9090', 'neck_rotation', 'hamstring_fold']
      },
      {
        id: 'golf_velocita_distanza',
        title: 'Velocità & Distanza Esplosiva',
        description: 'Potenza da terra, spinte laterali, core dinamico e swing veloci a vuoto per guadagnare metri col driver.',
        tag: 'Core & Potenza',
        category: 'core',
        goals: ['distanza', 'stabilita', 'rotazione'],
        effortType: 'forza',
        level: 'Energico',
        defaultRounds: 2,
        exercises: ['standing_t_turn', 'speed_swings', 'jump_squat', 'skater_hops', 'split_drive', 'russian_twist', 'side_plank', 'pushup']
      },
      {
        id: 'golf_post18',
        title: 'Recupero Post-18 Buche',
        description: 'Rilassa gambe, schiena e sistema nervoso dopo la partita per recuperare prima ed essere sciolto il giorno dopo.',
        tag: 'Schiena & Recupero',
        category: 'prevenzione',
        goals: ['resistenza', 'schiena'],
        effortType: 'mobilita',
        level: 'Tutti i livelli',
        defaultRounds: 1,
        workOverride: 45,
        restOverride: 10,
        skipWarmup: true,
        exercises: ['breathing', 'figure_four', 'hip_9090', 'spinal_twist', 'child_pose', 'hamstring_fold', 'quad_stretch', 'wrist_mobility']
      },
      {
        id: 'golf_stretching_finale',
        title: 'Stretching Completo Fine Allenamento (5–6 min)',
        description: 'Defaticamento dolce su tutto il corpo dalla testa ai piedi: collo, tronco, polsi, femorali, quadricipiti, glutei, schiena e respiro finale.',
        tag: 'Schiena & Recupero',
        category: 'prevenzione',
        goals: ['schiena', 'resistenza', 'rotazione'],
        effortType: 'mobilita',
        level: 'Tutti i livelli',
        defaultRounds: 1,
        workOverride: 30,
        restOverride: 10,
        isCooldown: true,
        skipWarmup: true,
        exercises: ['neck_rotation', 'side_reach', 'wrist_mobility', 'hamstring_fold', 'quad_stretch', 'figure_four', 'child_pose', 'breathing']
      }
    ];

    export const INTENSITY_PRESETS = {
      dolce:       { work: 30, rest: 18, deltaWork: -5, deltaRest: 2, label: '−5s lavoro / +2s rec.' },
      equilibrato: { work: 40, rest: 16, deltaWork: 0,  deltaRest: 0, label: 'Standard livello' },
      intenso:     { work: 50, rest: 14, deltaWork: 5,  deltaRest: -2, label: '+5s lavoro / −2s rec.' }
    };

export function getYoutubeTutorialUrl(ex) {
  if (ex && ex.defaultVideoId) {
    return `https://www.youtube.com/watch?v=${ex.defaultVideoId}`;
  }
  const q = encodeURIComponent(`${ex.name} esercizio golf tutorial`);
  return `https://www.youtube.com/results?search_query=${q}`;
}

export function parseEmbedVideoUrl(rawUrl) {
  if (!rawUrl) return null;
  const url = String(rawUrl).trim();
  if (!url) return null;
  // Direct MP4/WebM/Ogg video link
  if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(url)) {
    return { kind: 'video', src: url };
  }
  // YouTube watch / youtu.be / shorts / embed
  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  if (yt && yt[1]) {
    return { kind: 'iframe', src: `https://www.youtube-nocookie.com/embed/${yt[1]}?rel=0&playsinline=1` };
  }
  return null;
}
