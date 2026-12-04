
/* ==================== Bundled Medical Lexicon (offline) ====================
 * Approved radiology vocabulary used by the spelling assistant. It is seeded into the
 * `medicalTerms` store on first run so administrators can edit, extend or remove entries.
 * Words are grouped by category; plural/inflected forms are listed explicitly so nothing
 * is "guessed" as correct.
 */
window.RW_LEXICON = (function () {
  'use strict';
  const groups = {
    anatomy: `
      abdomen abdominal acetabular acetabulum achilles acromioclavicular acromion adnexa adnexal adrenal adrenals alveolar ampulla
      anal annulus annular antrum aorta aortic apex apical appendix appendiceal aqueduct arachnoid arcuate areola arterial arteries
      arteriole artery articular aryepiglottic atlas atlantoaxial atria atrial atrium auditory auricular axilla axillary axis azygos
      basal basilar biceps biliary bladder brachial brachiocephalic brainstem breast bronchi bronchial bronchus buccal bursa bursae
      calcaneal calcaneus calvaria calvarium calyces calyceal calices canthus capitate capitellum capsular capsule cardiac carina
      carotid carotids carpal carpus cartilage cartilaginous caudate cavernous cecal cecum celiac cerebellar cerebellum cerebral
      cerebrum cervical cervix chiasm chiasmatic choroid ciliary cingulate circle cisterna cisterns clavicle clavicular clivus coccygeal
      coccyx cochlea cochlear colic colon colonic commissure condylar condyle condyles conus cornu cornua coronal coronary corpus
      cortex cortical cortices costal costochondral costophrenic costovertebral cranial craniocervical cranium cribriform cricoid
      cruciate crura crus cubital cuboid cuneiform cul cystic deltoid deltoid dens dermal diaphragm diaphragmatic diaphysis diaphyseal
      digital disc discs disk disks distal dorsal duct ductal ducts duodenal duodenum dural dura ependyma ependymal epicondyle
      epididymis epidural epigastric epiglottis epiphyseal epiphysis esophageal esophagus ethmoid ethmoidal eustachian extensor
      facet facets falciform fallopian falx fascia fascial femoral femur fibula fibular fimbria flexor foramen foramina foraminal
      forearm fornix fossa fossae fovea frontal fundal fundus gallbladder ganglia ganglion gastric gastrocnemius gastroesophageal
      genicular glenohumeral glenoid glial globe glottic gluteal gluteus gracilis gyral gyri gyrus hallucis hamate hamstring
      hamstrings haustra hemidiaphragm hemithorax hepatic hepatis hila hilar hilum hip hippocampal hippocampus humeral humerus
      hyoid hypopharynx hypophysis hypothalamic hypothalamus ileal ileocecal ileum iliac iliacus iliopsoas ilium infraspinatus
      infratentorial infundibulum inguinal innominate insula insular interatrial intercondylar intercostal interhemispheric
      interosseous interpeduncular interspinous interventricular intervertebral intestinal intestine intraabdominal intraarticular
      intracranial intrahepatic intramedullary intraorbital intrapelvic intraperitoneal intrathecal intrathoracic intrauterine
      ischial ischium jejunal jejunum jugular kidney kidneys labral labrum labyrinth lacrimal lacunar lamina laminae laryngeal
      larynx lateral latissimus lenticular lentiform ligament ligaments ligamentous ligamentum linea lingual lingula lobar lobe
      lobes longus lumbar lumbosacral lumen lunate lung lungs lymphatic lymphoid malleolar malleoli malleolus mammary mandible
      mandibular manubrium masseter mastoid mastoids maxilla maxillary meatus medial median mediastinal mediastinum medulla
      medullaris medullary meningeal meninges meniscal menisci meniscus mesenteric mesentery metacarpal metacarpals metaphyseal
      metaphysis metatarsal metatarsals midbrain midline mitral muscle muscles muscular myocardial myocardium myometrial myometrium
      nasal nasopharyngeal nasopharynx navicular neural neuroforamina neuroforaminal nuchal nuclei nucleus occipital occiput
      ocular odontoid olecranon olfactory omental omentum optic orbit orbital orbits oropharyngeal oropharynx osseous ossicles
      ovarian ovaries ovary palatine palmar pancreas pancreatic papilla papillary paraaortic paracolic paranasal pararenal
      parasagittal paraspinal parathyroid paravertebral parenchyma parenchymal parietal parotid patella patellar pectoralis
      pedicle pedicles peduncle peduncles pelvic pelvis penile perianal pericardial pericardium perihepatic perineal perineum
      periosteal periosteum peripancreatic perirenal perisplenic peritoneal peritoneum periventricular peroneal peroneus petrous
      phalangeal phalanges phalanx pharyngeal pharynx phrenic pia pineal piriformis pisiform pituitary placenta plantar pleura
      pleural plexus pons pontine popliteal portal posterior precentral prepatellar presacral prevertebral prostate prostatic
      proximal psoas pubic pubis pudendal pulmonary putamen pyloric pylorus quadriceps radial radius rectal rectum renal
      retroperitoneal retroperitoneum retropharyngeal retrosternal rhomboid rib ribs rotator sacral sacroiliac sacrum sagittal
      saphenous sartorius scalp scaphoid scapula scapular sciatic sclera scrotal scrotum sella sellar semilunar seminal septal septum
      serosa serosal sesamoid shoulder sigmoid sinus sinuses skull soleus sphenoid sphenoidal sphincter spinal spinatus spine
      spinous spleen splenic sternal sternoclavicular sternum stomach striatum styloid subacromial subarachnoid subchondral
      subclavian subcutaneous subdeltoid subdural subependymal subgaleal sublingual submandibular subphrenic subscapularis
      subtalar supraclavicular suprarenal suprasellar supraspinatus supratentorial sural sylvian symphysis synovial synovium
      talar talus tarsal tarsus temporal temporomandibular tendon tendons tentorium teres testes testicular testis thalamic
      thalami thalamus thecal thoracic thoracolumbar thorax thymus thyroid tibia tibial tibialis tonsil tonsillar tonsils trachea
      tracheal transverse trapezium trapezius trapezoid triceps tricuspid trigone trochanter trochanteric trochlea trochlear
      tubal tuberosity turbinate turbinates turcica tympanic ulna ulnar umbilical uncinate uncovertebral ureter ureteral ureteric
      ureters urethra urethral urinary uterine uterus uvula vaginal vagina valve valves vascular vasculature vena venous ventral
      ventricle ventricles ventricular vermis vertebra vertebrae vertebral vesical vesicle vesicles vestibular vestibule vitreous
      vocal vulva xiphoid zygomatic`,
    pathology: `
      abscess abscesses adenoma adenomas adenomyosis adenopathy adhesion adhesions agenesis anaplastic aneurysm aneurysmal angioma
      angiomyolipoma ankylosis ankylosing anomaly anterolisthesis appendicitis arthritis arthropathy arthrosis ascites astrocytoma
      atelectasis atelectatic atheroma atherosclerosis atherosclerotic atrophic atrophy avulsion bronchiectasis bronchiolitis
      bronchitis bulging bulge bursitis calcification calcifications calcified calculi calculus capsulitis carcinoma carcinomas
      cardiomegaly cavernoma cellulitis chondromalacia chondroma cholangiocarcinoma cholangitis cholecystitis choledocholithiasis
      cholelithiasis cirrhosis cirrhotic colitis collapse collection collections colpocephaly compression condylomata congestion
      consolidation consolidations contusion contusions craniopharyngioma cyst cystadenoma cystitis cysts degeneration degenerative
      demyelinating demyelination dermoid desiccation desmoid diastasis dilatation dilation discitis dislocation dislocations
      displacement diverticula diverticulitis diverticulosis diverticulum dysplasia dysplastic ectasia ectatic edema edematous
      effusion effusions embolism embolus emphysema emphysematous empyema encephalitis encephalomalacia encephalopathy enchondroma
      endometrioma endometriosis endometrial endometrium enlargement enthesopathy ependymoma epidermoid erosion erosions exostosis
      extrusion fatty fibroadenoma fibroid fibroids fibroma fibrosis fibrotic fissure fistula fistulae fistulas fracture fractured
      fractures ganglioma ganglioneuroma gangrene gastritis glioblastoma glioma gliomas gliosis goiter granuloma granulomas
      granulomatous hamartoma hemangioma hemangiomas hemangiopericytoma haemangioma haemangiopericytoma hemarthrosis hematoma
      hematomas hemorrhage hemorrhagic haemorrhage hemothorax hepatitis hepatomegaly hepatosplenomegaly herniated herniation
      herniations hernia hernias heterotopia hydatid hydrocele hydrocephalus hydronephrosis hydropneumothorax hydrosalpinx
      hydroureter hydroureteronephrosis hygroma hyperemia hyperplasia hyperplastic hypertrophic hypertrophy hypoplasia hypoplastic
      impingement infarct infarcts infarction infarctions infection infiltrate infiltrates infiltration infiltrative inflammation
      inflammatory intussusception ischemia ischemic ischaemic keloid laceration lacunar leiomyoma leiomyomas lesion lesions
      leukomalacia lipoma lipomas lipomatosis listhesis lithiasis lordosis lymphadenitis lymphadenopathy lymphangioma lymphocele
      lymphoma macroadenoma malacia malalignment malignancy malignant malrotation mastitis mastoiditis medulloblastoma meningioma
      meningiomas meningitis meningocele meniscopathy mesothelioma metastases metastasis metastatic microadenoma microangiopathic
      microangiopathy mucocele myelitis myeloma myelomalacia myelopathy myositis necrosis necrotic neoplasm neoplasms neoplastic
      nephritis nephrocalcinosis nephrolithiasis neurinoma neurofibroma neurofibromatosis neuroma nodularity nodule nodules
      obstruction occlusion oligodendroglioma osteoarthritis osteoarthrosis osteochondral osteochondritis osteochondroma osteoma
      osteomalacia osteomyelitis osteonecrosis osteopenia osteophyte osteophytes osteophytic osteoporosis osteoporotic osteosarcoma
      otomastoiditis pancreatitis papilloma papilledema pathology perforation pericarditis periostitis peritonitis phlegmon
      plasmacytoma pleurisy pneumatosis pneumonia pneumonitis pneumoperitoneum pneumothorax polyp polyposis polyps prolapse
      prolapsed protrusion protrusions pseudocyst pyelonephritis pyocele pyonephrosis radiculopathy retrolisthesis retropulsion
      rupture ruptured sacroiliitis sarcoidosis sarcoma schwannoma sclerosis sclerotic scoliosis septation septations seroma
      sinusitis spondylitis spondyloarthropathy spondylolisthesis spondylolysis spondylosis splenomegaly stenosis stenoses stenotic
      steatosis stricture strictures subluxation synovitis syringomyelia syrinx tear tears tendinitis tendinopathy tendinosis
      tenosynovitis teratoma thickening thrombosis thrombotic thrombus thymoma tortuosity tortuous trauma traumatic tuberculoma
      tuberculosis tumor tumors tumour tumours ulcer ulceration ulcers uropathy varicocele varices vasculitis vasogenic
      ventriculomegaly volvulus`,
    imaging: `
      acquisition adc angiogram angiography arterial artefact artefacts artifact artifacts attenuation axial bilateral bilaterally
      cholangiopancreatography contrast coronal cranio craniocaudal densities density diffusion doppler echogenic echogenicity enhanced
      enhancement enhancing fat flair gadolinium gradient heterogeneous heterogeneously heterogenous hyperattenuating hyperdense
      hyperdensity hyperechoic hyperintense hyperintensities hyperintensity hypoattenuating hypodense hypodensity hypoechoic
      hypointense hypointensity intensities intensity isodense isoechoic isointense mammogram mammography multiplanar multislice
      myelogram myelography native nonenhanced oblique opacification opacities opacity parasagittal perfusion phase planar
      postcontrast precontrast projection projections radiograph radiographs radiography reconstruction reconstructions sagittal
      scan scanned scans sequence sequences signal signals slice slices sonographic sonography spectroscopy stir susceptibility
      tomography tractography ultrasound unenhanced venography venous weighted window windows`,
    descriptors: `
      abnormal abnormalities abnormality absent anechoic anterior anteroposterior apparent appearance appearances asymmetric
      asymmetrical asymmetry atypical axial benign bilobed borderline broad central centrally chronic circumferential circumscribed
      collapsed comminuted complete complex concave congenital consistent contour contours convex cortical cystic diffuse diffusely
      discrete displaced distended dominant ectopic eccentric enlarged evaluable exophytic expansile extraaxial extramedullary
      extrinsic focal focally fusiform gross heterotopic homogeneous homogeneously homogenous hypervascular hypovascular inferior
      inferiorly intact intraaxial intraluminal intramural intrinsic irregular irregularity isolated lobulated localized loculated
      marginal medially mild mildly minimal moderate moderately mucosal multifocal multilevel multilobulated multiloculated
      multinodular multiple multiseptated narrowed narrowing nodular nondisplaced obliterated obliterative orthotopic paracentral
      partial patent periapical peripheral peripherally polypoid posterior posteriorly posterolateral postoperative preserved
      prominent proximal radiolucent radiopaque reactive regular residual retracted scattered segmental septated sessile severe
      severely smooth solitary subacute subcapsular subtle superior superiorly symmetric symmetrical tiny transmural undisplaced
      unilateral unremarkable wedge wedged well`,
    // vocabulary of the reference library (MRI / CT / US / X-RAY)
    library: `
      angulation anteverted appendicolith avascular axillae bronchograms cardiothoracic cavitation cerebellopontine colles
      compressible contralateral corticomedullary echotexture fibroglandular gestational hydration hypodensities interstitial
      intracerebral intraparenchymal intraventricular junctional kerley kyphosis microcalcifications multisequence neurosurgical
      ostiomeatal patellofemoral pelviureteric periappendiceal pericholecystic perinephric phasic pneumatized radicles radicular
      subchorionic sulci tibiofemoral transabdominal transvaginal vacuo valsalva vascularity retroverted hilum hila crl tirads
      echogenic echogenicity fibroadenomas follicles hepatomegaly hydroureteronephrosis kub retroperitoneum sonographic`,
    // valid terms used in the department's own reports (checked by hand against the 3,928-report corpus)
    corpus: `
      abdominis acromio adenomyotic amylase anteriorly antral aplasia areolar articularis ataxia bibasal bicipital biloma blount bosniak
      branchial bronchiectatic bronchiolitic bronchogram bronchoscopy bronchovascular budd calcific calculous calvarial capitulum capsulated
      cardiomediastinal cauda cava cavitary centrum cerebritis chiari chiasma chondral chondroid coeliac codominant compressive conal
      conjunctival consolidative cortically coxa craniofacial cystectomy diverticular dorsum drainable dysphagia emboli encasement
      encephalomalacic endometriomas endometritis enteric equina extracapsular extracranial extradural extrahepatic extraocular extraosseous
      extrauterine fasciitis ficat fistulous flavum flexion flexure gleno goitrous granulosa gynecologic haemorrhagic hernial hiatal hindfoot
      hypochondrial hypoenhancing hypotension hypoxic idiopathic ileus incisional incus infarcted infective infraumbilical infrarenal
      insertional instillation internus intestinalis intradural intraductal intraligamentous intrameniscal intraocular intraosseous
      intrasubstance intraspinal intravesical inversus isoattenuating leftward levator ligation lingular lipase liquefactive lobular
      loculation luminal luteum lytic magna mal masticator maximus medius modic morphologically mucinous mucoid multilocular multiphasic
      myelination myelographic myelomalacic myelopathic myxoid neoplasia nidus nonspecific oophorectomy opacified opacifies osteoarthritic
      osteoid osteolytic osteopenic ovale overdistended paramedian paraovarian parapharyngeal parasellar paraseptal paratracheal
      paraumbilical parauterine parieto patency pellucidum pelvi perigastric perinatal periorbital perirectal perisylvian periarticular
      pericyst physiologic plantaris pneumonic polypoidal porta postmenopausal preperitoneal proptosis pulsion pyelitis radialis
      radiocarpal radiological radiosurgery rami ramus rathke recti rectus reparative restaging retractile retrocecal retropulsed
      sacralization salpingo schmorl schmorls septate sequelae situs sinogram spasticity sphincteric spiculated spondylitic spondylotic
      sternomastoid stromal subarticular subcortical subendometrial subglottic subhepatic submental submucosal subpleural subsegmental
      subserosal sulcal supraorbital suprapubic tarsi tegmen temporo tendinopathic tendinous tentorial tracheostomy transection tubo
      tympani ulcerative urinoma valvular vasculitic vergae visualised characterised workup oedema plicae mullerian hydroureters
      callosum hypertensive staghorn ostiomeatal osteomeatal
      semiovale intracavitary gliotic pelvicalyceal supralevator temporoparietal intersphincteric extrasphincteric transsphincteric
      suprasphincteric cannulation seromas pansinusitis interlobular pilar malunion malrotated angiomas partum spondylodiscitis duodenitis
      leptomeningeal proteinaceous hysterosalpingography femorotibial sequestrated cutaneous endoscopy achalasia polycystic prolactin
      hemoperitoneal hemoperitoneum pneumobilia vesicoureteric arthroscopic pedunculated nephrogram histopathological rectosigmoid
      abdominopelvic colostomy frontoparietal parametrial centrilobular hysteroscopy cavum ischioanal aortopulmonary cerebrovascular
      follicular amenorrhea mesorectal urogram bronchogenic extravasation juxtacortical anastomosis convexities fibromuscular lumpectomy
      endocervical carpometacarpal aortomesenteric pneumomediastinum tracheobronchial anterolateral capsuloligamentous posteromedial
      hematuria pyosalpinx ulnocarpal oculomotor squamous endoscopic trabeculation pachymeningeal mellitus laparoscopic fasciopathy
      hematosalpinx tibiotalar cystadenofibroma appendicular osteoblastoma ipsilateral fibrocartilage neurogenic pneumocephalus nabothian
      dysraphism diverticulation spondylodegenerative`,
    terms: `
      ampullary anticoagulation apposition biopsy calcaneofibular cholecystectomy craniotomy decompression differential discectomy
      encephalomalacia endplate endplates excision fna fixation follow fusion hysterectomy intramuscular laminectomy mastectomy
      multilevel nephrectomy postsurgical resection splenectomy stent thoracotomy thyroidectomy`,
    // abbreviations: matched case-insensitively and never "corrected"
    abbreviations: `
      aca acas acl adc ap avm avn bg cbd cc chd cm csf ct cxr dd ddx dw dwi ecg flair fna gb gre hcc hu iac ica icas ivc kub lcl ll lll ln
      lns lt lul mca mcas mcl mm mra mrcp mri mrv ng pa pca pcas pcl pcos pid puj rll rml rt rul sag sol stir svc swi tb tia tirads tlif
      ub us vuj ml mg cmh bi rads birads lirads t1 t2 c1 c2 c3 c4 c5 c6 c7 t3 t4 t5 t6 t7 t8 t9 t10 t11 t12 l1 l2 l3 l4 l5 s1 s2`,
  };
  // Prefixes used as separate words in these reports ("supra sellar", "para vertebral") — accepted, never corrected
  const prefixes = 'supra infra intra inter para peri pre post retro sub trans micro macro hyper hypo multi extra';

  const words = {};
  for (const [cat, list] of Object.entries(groups)) {
    list.split(/\s+/).filter(Boolean).forEach(w => { if (!words[w]) words[w] = cat; });
  }
  prefixes.split(' ').forEach(w => { if (!words[w]) words[w] = 'prefix'; });

  // Common misspellings -> correction (seed knowledge; shown as suggestions, never auto-applied)
  const corrections = {
    meylogram: 'myelogram', mylogram: 'myelogram', hydrourter: 'hydroureter', hydrouter: 'hydroureter', soild: 'solid',
    ascities: 'ascites', mylitis: 'myelitis', mylopathy: 'myelopathy', apperances: 'appearances', apperance: 'appearance',
    ligment: 'ligament', ligments: 'ligaments', variesis: 'varices', susspious: 'suspicious', suspecious: 'suspicious',
    trumatic: 'traumatic', conture: 'contour', burcitis: 'bursitis', adenxial: 'adnexal', rective: 'reactive',
    enhacment: 'enhancement', enhancment: 'enhancement', creast: 'crest', granloma: 'granuloma', granlomas: 'granulomas',
    appera: 'appear', pitutary: 'pituitary', encephaloacia: 'encephalomalacia', signficant: 'significant', plateua: 'plateau',
    sacn: 'scan', peumnonitis: 'pneumonitis', atlectatic: 'atelectatic', astorocytoma: 'astrocytoma', thrombtic: 'thrombotic',
    desnity: 'density', hypodens: 'hypodense', thses: 'these', wavey: 'wavy', stong: 'strong', homogenus: 'homogeneous',
    heterogenus: 'heterogeneous', hemorrage: 'hemorrhage', haemorrage: 'haemorrhage', seller: 'sellar', menisus: 'meniscus',
    effussion: 'effusion', efusion: 'effusion', hydronephrosos: 'hydronephrosis', parenchma: 'parenchyma',
    esionphlic: 'eosinophilic', spinatous: 'spinatus', sphentric: 'sphincteric',
    // verified misspellings from the department's 3,928 reports (always suggestions; never applied automatically)
    ascitis: 'ascites', circumferntial: 'circumferential', circumferntail: 'circumferential', urinarybladder: 'urinary bladder', nodulaity: 'nodularity',
    apperas: 'appears', appeas: 'appears', pylitis: 'pyelitis', truma: 'trauma', doudenum: 'duodenum', pitutary: 'pituitary', aknown: 'a known', ankown: 'a known',
    anknown: 'a known', aknow: 'a known', urteric: 'ureteric', protensious: 'proteinaceous', protenious: 'proteinaceous', bronchectasis: 'bronchiectasis',
    urters: 'ureters', strainding: 'stranding', ceacum: 'cecum', demylination: 'demyelination', nasopharyngeral: 'nasopharyngeal', panceatitis: 'pancreatitis',
    hydrouter: 'hydroureter', hydrourte: 'hydroureter', evel: 'level', headach: 'headache', archanoid: 'arachnoid', opacift: 'opacity', tarlove: 'Tarlov',
    transtion: 'transition', inflammed: 'inflamed', modertae: 'moderate', communited: 'comminuted', osteophytesc: 'osteophytes', involvment: 'involvement',
    involment: 'involvement', osteophy: 'osteophyte', otomasoditis: 'otomastoiditis', peumoperitonium: 'pneumoperitoneum', condolidation: 'consolidation',
    hypointenset: 'hypointense T', hyperintenset: 'hyperintense T', calcifed: 'calcified', brainexam: 'brain exam', areated: 'aerated', vailable: 'available',
    availabl: 'available', oophrectomy: 'oophorectomy', assesed: 'assessed', mipd: 'mild', peristent: 'persistent', jujenum: 'jejunum', pathches: 'patches',
    chaisma: 'chiasma', adenxia: 'adnexa', adenxal: 'adnexal', femure: 'femur', calvicular: 'clavicular', gaint: 'giant', examinationmri: 'examination MRI',
    anyrusm: 'aneurysm', follys: "Foley's", thickeness: 'thickness', cuadate: 'caudate', tendenopathy: 'tendinopathy', spondylisthesis: 'spondylolisthesis',
    appenances: 'appearances', seosal: 'serosal', itra: 'intra', complexe: 'complex', nflammatory: 'inflammatory', pylonephritis: 'pyelonephritis',
    smmoth: 'smooth', flexture: 'flexure', physisan: 'physician', nervet: 'nerve', tnoted: 'noted', cerbellum: 'cerebellum', overlpaing: 'overlapping',
    hieght: 'height', colonoscop: 'colonoscopy', masees: 'masses', cbut: 'but', dygenesis: 'dysgenesis', sinuse: 'sinuses', dedema: 'edema', lobec: 'lobe',
    showin: 'showing', aalso: 'also', largec: 'large', facese: 'faeces', impagment: 'impingement', conditionin: 'conditioning', distribance: 'disturbance',
    hystrectomy: 'hysterectomy', flextion: 'flexion', humeus: 'humerus', ovarain: 'ovarian', ovaria: 'ovarian', qexamination: 'examination', disf: 'disc',
    dscending: 'descending', migrane: 'migraine', previos: 'previous', sugget: 'suggest', chnages: 'changes', hydroceplaus: 'hydrocephalus',
    operatived: 'operative', urtheral: 'urethral', trapezus: 'trapezius', uncinet: 'uncinate', elumbosacral: 'lumbosacral', ndplate: 'endplate',
    frcatures: 'fractures', fractute: 'fracture', smallosteophytes: 'small osteophytes', descrese: 'decrease', fibrular: 'fibular', appendicolth: 'appendicolith',
    urerte: 'ureter', narrowingat: 'narrowing at', liverlobe: 'liver lobe', enometrium: 'endometrium', cystfibroadenoma: 'cyst fibroadenoma',
    showingcircumferential: 'showing circumferential', clrave: 'cleavage', odotoid: 'odontoid', eith: 'with', insed: 'inside', tharlt: 'that',
    centa: 'centri', abd: 'and', plicas: 'plicae', apperance: 'appearance',
    lossing: 'losing', ostyoltic: 'osteolytic', granluation: 'granulation', hydrattid: 'hydatid', changeneed: 'change need', leftc: 'left', golttic: 'glottic',
    alse: 'also', viterous: 'vitreous', appeats: 'appears', vessles: 'vessels', pleuraleffusion: 'pleural effusion', myloma: 'myeloma', findal: 'fundal',
    spermitic: 'spermatic', liquifed: 'liquefied', sidded: 'sided', effct: 'effect', supcapsular: 'subcapsular', thickenin: 'thickening',
    meduloblastoma: 'medulloblastoma', acalculus: 'acalculous', endometiuma: 'endometrioma', sequestrared: 'sequestrated', soulder: 'shoulder',
    hydrorter: 'hydroureter', minimall: 'minimal', measrment: 'measurement', hematona: 'hematoma', subseosal: 'subserosal', hiulm: 'hilum',
    retroperioinum: 'retroperitoneum', centrumsemiovale: 'centrum semiovale', differinattion: 'differentiation', longtindual: 'longitudinal',
    doudenitis: 'duodenitis', semiovle: 'semiovale', cytic: 'cystic',
  };
  // corrections that are certain enough to apply automatically when CLEANING imported reference texts
  // (spacing/punctuation are always cleaned; ambiguous ones such as abd->and, seller->sellar in other contexts, are not here)
  const safeCorrections = new Set(['meylogram', 'mylogram', 'hydrourter', 'hydrouter', 'hydrourte', 'ascities', 'ascitis', 'apperances', 'apperance', 'appenances',
    'soild', 'ligment', 'ligments', 'mylitis', 'nodulaity', 'burcitis', 'apperas', 'appeas', 'circumferntial', 'circumferntail', 'trumatic', 'truma', 'doudenum',
    'susspious', 'adenxial', 'adenxal', 'adenxia', 'pitutary', 'urteric', 'urters', 'protensious', 'protenious', 'bronchectasis', 'atlectatic', 'conture',
    'strainding', 'ceacum', 'desnity', 'enhacment', 'enhancment', 'demylination', 'plateua', 'nasopharyngeral', 'panceatitis', 'headach', 'archanoid', 'transtion',
    'inflammed', 'modertae', 'communited', 'osteophytesc', 'involvment', 'involment', 'otomasoditis', 'peumoperitonium', 'condolidation', 'calcifed', 'oophrectomy',
    'peumnonitis', 'assesed', 'peristent', 'jujenum', 'pathches', 'chaisma', 'femure', 'calvicular', 'mylopathy', 'anyrusm', 'thickeness', 'granloma', 'granlomas',
    'variesis', 'cuadate', 'tendenopathy', 'spondylisthesis', 'seosal', 'nflammatory', 'pylonephritis', 'smmoth', 'tnoted', 'cerbellum', 'overlpaing', 'hieght',
    'masees', 'cbut', 'hystrectomy', 'humeus', 'ovarain', 'dscending', 'migrane', 'previos', 'sugget', 'chnages', 'hydroceplaus', 'urtheral', 'trapezus',
    'frcatures', 'fractute', 'smallosteophytes', 'appendicolth', 'narrowingat', 'liverlobe', 'enometrium', 'showingcircumferential', 'odotoid', 'pitutary',
    'astorocytoma', 'encephaloacia', 'signficant', 'sacn', 'thrombtic', 'urinarybladder', 'aknown', 'ankown', 'anknown', 'aknow', 'eith', 'tharlt', 'insed',
    'evel', 'mipd', 'pylitis', 'flextion', 'distribance', 'impagment', 'thses', 'trumatic', 'susspious', 'peumnonitis', 'esionphlic',
    'opacift', 'areated', 'vailable', 'availabl', 'gaint', 'creast', 'complexe', 'physisan', 'stong', 'nervet', 'colonoscop', 'dygenesis', 'lobec', 'showin',
    'lossing', 'ostyoltic', 'largec', 'granluation', 'conditionin', 'operatived', 'uncinet', 'elumbosacral', 'ndplate', 'descrese', 'fibrular', 'urerte',
    'cystfibroadenoma', 'clrave', 'hydrattid', 'changeneed', 'leftc', 'golttic', 'viterous', 'appeats', 'vessles', 'pleuraleffusion', 'myloma', 'findal',
    'spermitic', 'liquifed', 'sidded', 'effct', 'supcapsular', 'thickenin', 'meduloblastoma', 'acalculus', 'endometiuma', 'sequestrared', 'soulder',
    'hydrorter', 'minimall', 'measrment', 'hematona', 'subseosal', 'hiulm', 'retroperioinum', 'centrumsemiovale', 'differinattion', 'longtindual',
    'doudenitis', 'brainexam', 'examinationmri', 'dedema', 'facese', 'disf']);

  // Words that frequently signal contradictions when both negated and affirmed in one report
  const findingTerms = `fracture fractures mass masses lesion lesions stone stones calculus calculi hydronephrosis hydrocephalus
    effusion bleeding hemorrhage infarction infarct collection collections abscess hernia herniation dislocation stenosis
    cyst cysts nodule nodules lymphadenopathy adenopathy ascites pneumothorax thrombosis edema tear osteophytes discitis
    osteomyelitis compression shift atrophy`.split(/\s+/).filter(Boolean);

  return { words, corrections, safeCorrections, findingTerms, prefixes: prefixes.split(' ') };
})();
