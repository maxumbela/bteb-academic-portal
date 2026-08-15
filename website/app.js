/**
 * BTEB RESULT FINDER - COMPREHENSIVE CLIENT APPLICATION
 * Supports dual-mode: Fast Backend REST API + Standalone Client-side JSON fallback
 * Handles All 8 Semesters, GPAs, CGPA, Referred Subjects, and Re-scrutiny Records
 */

(function () {
  'use strict';

  // Global State
  const BTEB_SUBJECTS = {
  "25711": "Bangla-I",
  "25712": "English-I",
  "25721": "Bangla -II",
  "25722": "English-II",
  "25811": "Social Science",
  "25812": "Physical Education & Life Skills Development",
  "25831": "Business Communication",
  "25841": "Accounting",
  "25851": "Principles of Marketing",
  "25852": "Industrial Management",
  "25853": "Innovation & Entrepreneurship",
  "25911": "Mathematics -I",
  "25912": "Physics -I",
  "25913": "Chemistry",
  "25916": "Statistics",
  "25921": "Mathematics-II",
  "25922": "Physics-II",
  "25931": "Mathematics-III",
  "26711": "Basic Electricity",
  "26712": "Electrical Engineering Materials",
  "26721": "Electrical Circuits-I",
  "26722": "Electrical Engineering Drawing",
  "26731": "Electrical Circuits-II",
  "26732": "Electrical Appliances",
  "26741": "Electrical Installation,Planning and Estimating",
  "26742": "DC Machine",
  "26751": "Generation of Electrical Power",
  "26752": "Electrical & Electronic Measurements-I",
  "26753": "Testing and Maintannance of Electrical Equipments",
  "26761": "AC Machine-I",
  "26762": "Transmission and Distribution of Eectrical Power-I",
  "26763": "Electrical & Electronic Measurements-II",
  "26764": "Transmission and Distribution of Electrical Power",
  "26771": "AC Machine-II",
  "26772": "Transmission and Distribution of Ellectrical Power-II",
  "26773": "Switch Gear and Protection",
  "26811": "Basic Electronics",
  "26821": "Electronic Devices and Circuits",
  "26831": "Digital Electronics-I",
  "26832": "Power Electronics",
  "26833": "Industrial Electronics",
  "26841": "Digital Electronics-II",
  "26842": "Communication Engineering",
  "26843": "Networks, Filters and Transmission lines",
  "26845": "Digital Electronics",
  "26851": "Television Engineering",
  "26852": "Electronic Appliancs",
  "26853": "Microprocessor & Microcontroller",
  "26861": "TV Studio and Broadcastig",
  "26862": "Microcontroller and Embedded System",
  "26871": "Microwave Radar and Navigation Aids",
  "26872": "Industrial Automation and PLC",
  "26873": "Control System and Robotics",
  "26875": "Automation Engineering & PLC",
  "28511": "Computer Application",
  "28521": "Python Programming",
  "28531": "Application Development Using Python",
  "28533": "IT Support Services",
  "28541": "Java Programming",
  "28542": "Data Structure & Algorithm",
  "28543": "Computer Peripherals & Interfacing",
  "28544": "Web Design & Development-I",
  "28551": "Application Development Using Java",
  "28552": "Web Design & Development-II",
  "28553": "Computer Architecture & Microprocessor",
  "28554": "Data Communication",
  "28555": "Operating System",
  "28561": "Database Management System",
  "28562": "Copmputer Networking",
  "28563": "Sensor & IoT System",
  "28564": "Microcontroller Based System Design & Development",
  "28565": "Surveillance Security System",
  "28567": "Progamming in C",
  "28571": "Digital Marketing Technique",
  "28572": "Network Administration & Services",
  "28573": "Cyber Security & Ethics",
  "28574": "Apps Development Project",
  "28575": "Multimedia & Animation",
  "26411": "Civil Engineering Metarials",
  "26421": "Civil Engineering Drawing",
  "26431": "Structural Mechanics",
  "26432": "Surveying-I",
  "26433": "Construction Process-I",
  "26434": "Basic Construction Process",
  "26441": "Construction Process-II",
  "26442": "Estimating & Costing-I",
  "26443": "Civil CAD-I",
  "26444": "Surveying-II",
  "26445": "Geotechnical Engineering",
  "26446": "Hydrology",
  "26447": "Basic Estimating & Costing",
  "26451": "Foundation Engineering",
  "26452": "Civil CAD-II",
  "26453": "Surveying-III",
  "26454": "Theory of Structure",
  "26455": "Water Supply Engineering",
  "26456": "Hydraulics",
  "26457": "Water Supply and Sanitary Engineering",
  "26461": "Water Resources Engineering",
  "26462": "Advance Surveying",
  "26463": "Transportation Engineering-I",
  "26464": "Design of Structure-I",
  "26472": "Sanitary Engineering",
  "26473": "Transportation Engineering-II",
  "26474": "Design of Structure-II",
  "26475": "Estimating & Costing-II",
  "27011": "Engineering Drawing",
  "27012": "Machine Shop Practice-I",
  "27021": "Mechanical Engineering Drawing",
  "27031": "Mechanical Engineering Materials",
  "27032": "Machine Shop Practice-II",
  "27041": "Engineering Mechanics",
  "27042": "Machine Shop Practice III",
  "27043": "Metallurgy2",
  "27044": "Applied Mechanics",
  "27051": "Fluid Mechanics & Machineries",
  "27052": "Mechanical Estimating & Costing",
  "27053": "Advanced Welding-I",
  "27054": "Foundry & Pattern Making",
  "27055": "Manufacturing Process",
  "27061": "Strength of Materials",
  "27062": "Mechanical Measurement & Metrology",
  "27063": "CAD & CAM",
  "27064": "Advanced Welding-II",
  "27065": "Plant Engineering & Maintainance",
  "27071": "Design of Machine Elements",
  "27072": "Tool Design",
  "27073": "Heat Treatment of Metal",
  "27075": "Production Planning & Control",
  "65911": "Mathematics-I",
  "65912": "Physics-I",
  "65913": "Chemistry",
  "65921": "Mathematics-II",
  "65922": "Physics-II",
  "65931": "Mathematics-III",
  "65811": "Social Science",
  "65812": "Physical Education",
  "65841": "Business Organization & Communication",
  "65851": "Accounting Theory & Practice",
  "65852": "Industrial Management",
  "65853": "Innovation & Entrepreneurship",
  "65711": "Bangla",
  "65712": "English",
  "66611": "Computer Application",
  "66621": "Database Management System",
  "66631": "Programming Essentials (Python)",
  "66641": "Object Oriented Programming (Java)",
  "66651": "Web Development",
  "66661": "Microprocessor & Microcontroller",
  "66711": "Basic Electricity",
  "66721": "Electrical Circuits-I",
  "66731": "Electrical Circuits-II",
  "66741": "Electrical Installation, Planning and Estimating",
  "66751": "Generation of Electrical Power",
  "66761": "AC Machines-I",
  "66771": "AC Machines-II",
  "66811": "Basic Electronics",
  "66411": "Civil Engineering Materials",
  "67011": "Engineering Drawing",
  "67041": "Engineering Mechanics",
  "67051": "Fluid Mechanics & Machinery",
  "29551": "Flexo & Can Printing",
  "29063": "Environmenatl Auditing",
  "28651": "Radiology and Imaging Equipment",
  "28351": "Turbine Engine Principles and Construction",
  "28251": "Gas Turbine Engine Starting and Monitoring",
  "27951": "Marine Auxiliary Systems",
  "27751": "Glass Melting Furnace",
  "27651": "White Wares",
  "26951": "Food Microbiology-II",
  "26351": "Chemical Engineering Operation-III",
  "26151": "Architectural Design-IV",
  "29651": "Advertising Design",
  "29851": "Footwear Manufacturing - III",
  "26121": "Architectural Design-I",
  "26141": "Architectural Design-III",
  "29845": "Footwear Design - I",
  "29643": "Video and Sound Editing",
  "29441": "Radio and TV Engineering",
  "28841": "Construction Methodology-II",
  "28641": "Dental Equipment",
  "28243": "Aircraft Hardware",
  "27843": "Advanced Surveying-I",
  "27742": "Glass Mould & Die - II",
  "27644": "Model and Mould Fabrication-II",
  "27131": "Engineering Thermodynamics",
  "26942": "Food Preservation-I",
  "26341": "Chemical Engineering Operation-II",
  "29872": "International Trade and Finance",
  "29672": "Packaging Design-II",
  "29071": "Energy & Environmental Engineering",
  "26171": "Architectural Project",
  "28271": "Aviation Legislation-Framework",
  "28042": "Welding",
  "27771": "Glass Products - II",
  "27671": "Ceramic Engineering Project",
  "27271": "RAC System Analysis",
  "26971": "Food Engineering Operation-II",
  "26371": "Chemical Engineering Operation-V",
  "28862": "Building Facilities & Law",
  "27953": "Marine Fuels & Lubricants",
  "29261": "Microprocessor & Microcontroller Aplications",
  "26133": "Working Drawing-I",
  "26912": "Food Safety & Hygiene Management",
  "27633": "Ceramic Plants and Equipment",
  "27733": "Preparation of Glass Raw Materials",
  "27834": "Geodetic Surveying",
  "27975": "Applied Mechanics",
  "28831": "Construction Methodology-I",
  "29431": "Telecom Workshop and Outside Plant",
  "26152": "History of Architecture-II",
  "27752": "Glass Fabrication - II",
  "29462": "Wireless and Mobile Communication",
  "29052": "Environmental Microbiology",
  "28661": "Diagonestic and Laboratory Equipment",
  "28352": "Aircraft Electronics",
  "28252": "Aircraft Landing Gear",
  "28053": "Ship Construction & Repair",
  "27852": "Hydraulics & Hydrology",
  "29552": "Color Printing-I",
  "27652": "Heavy Clay Products",
  "27152": "Power Plant Enginnering",
  "26552": "Wood Working Machine-I",
  "26352": "Chemical Process Industries-II",
  "29821": "Footwear Engineering Fundamentals",
  "26941": "Food Microbiology-I",
  "28341": "Aircraft AC Power",
  "28241": "Aircraft Fuel and Fire Protection System",
  "28041": "Naval Architecture",
  "27841": "Aerial Photography and Photogrammetry",
  "27743": "Glass Fabrication - I",
  "27641": "Ceramic Test and Calculation",
  "27262": "RAC Plant Installation Maintenance & Operation",
  "29241": "Electrical Circuits & Machine",
  "26343": "Oil, Fats & Waxes",
  "26262": "Suspension, Brake, Steering & Transmission System of Vehicle",
  "26143": "Working Drawing -II",
  "29541": "Screen Printing",
  "29841": "Footwear Manufacturing - II",
  "28642": "Anesthesia and Respiratory Equipment",
  "29442": "IT Support and IoT Basics",
  "29664": "Image Manipulation",
  "29866": "Automation in Footwear Industry",
  "28356": "Aircraft Digital Technique",
  "27251": "Heating Ventilation & Air Conditioning (HVAC)",
  "27141": "IC Engine Details",
  "26944": "Food Packaging",
  "26361": "Chemical Engineering Operation-IV",
  "26252": "Advance Automotive Mechanisms",
  "29051": "Water and Waste Water Engineering",
  "29041": "Environmental Studies",
  "27962": "Marine Electrical Installation & Instrumentation",
  "28863": "Steel Structures",
  "26134": "Climatology",
  "26211": "Automobile Fundamentals",
  "26312": "Safety in Chemical Industry",
  "26572": "Furniture Fitting & Assembly",
  "26932": "Food Industrial Chemistry",
  "27111": "Power Engineering Fundmental",
  "27833": "Introduction of Geography",
  "27971": "Leadership & Professional Ethics",
  "28232": "Principles of Gas Turbine Engine",
  "29632": "Basic Photography",
  "29274": "Robotics, Manufacture & Process Engineering",
  "29073": "Climate Change and Adaptability",
  "28331": "Aircraft DC Power System",
  "29251": "Programmable Logic Controller",
  "27853": "Advanced Surveying-II",
  "29451": "Multimedia and Webpage Design",
  "29553": "Printing Quality Control",
  "29653": "Design & Editing",
  "29853": "Physical Testing - I",
  "29053": "Geographic Information System (GIS) & Remote Sensing",
  "28654": "Bio-Medical Instruments",
  "28653": "Physiotherapy and Rehabilitation Devices",
  "28353": "Aircraft System- II",
  "28253": "Airconditioning and Pressurization system",
  "27753": "Ceramic Manufracturing - I",
  "27653": "Ceramic Instrumentation and Process Control",
  "27241": "Circuits and Electrical Machine in RAC",
  "26953": "Food Biotechnology",
  "26553": "Wood CAD & CAM",
  "26353": "Water Treatment Technology",
  "28662": "Microprocesor and Biomedical Application",
  "29042": "Environmental Chemistry",
  "29232": "Basic Mechatronics",
  "29443": "Data Communications and Networking",
  "29642": "Graphic Design-II",
  "29843": "Leather Manufacturing - I",
  "28344": "Aircraft System I",
  "28245": "Aircraft Gas Turbine Engine Construction and systems",
  "27844": "Digital Cartography",
  "27775": "Furnace Design & Construction",
  "27645": "Ceramic Body Preparation",
  "26945": "Dairy Products",
  "26541": "Wood Engineering Machanics",
  "26342": "Chemical Process Industries-I",
  "29273": "Networks & Communications",
  "26131": "Architectural Design-II",
  "26271": "Electrical, Electronic & Vehicle Networking System",
  "26372": "Chemical Process Industries-IV",
  "26972": "Food Process Industries-II",
  "27274": "RAC for Food Preservation",
  "27672": "Advanced Ceramic Products",
  "27954": "Marine IC Engine Operation & Maintenance",
  "28272": "Air Navigation Orders",
  "28671": "Advance Biomedical Equiment",
  "29072": "Solid and Hazardous Waste Engineering",
  "29471": "Microwave Engineering and Antennas",
  "29675": "Graphic Communication",
  "29871": "Production Planning for Footwear Manufacture",
  "29561": "Printing Costing & Estimating",
  "29062": "Air Pollution & Control Engineering",
  "26163": "Landscape Design",
  "26362": "Chemical Process Industries-III",
  "26561": "Wood Working Machine-II",
  "26962": "Food Process Industries-I",
  "28261": "Aircraft Equipment and Furnishing",
  "27261": "Cooling & Heating Load Calculation",
  "27662": "Drier, Kiln and Furnace",
  "27761": "Ceramic Manufacturing - II",
  "27861": "Principles of Topographic Survey",
  "27963": "Shipboard Deck machinery, Out-fittings & Bridge Equipment",
  "28861": "Advanced Construction",
  "28361": "Aircraft Autopilot System",
  "29861": "Footwear Manufacturing - IV",
  "29921": "Tourism in Bangladesh",
  "29844": "Corpoarte Scocial Responcibilies",
  "29641": "Image Carrier Preparation",
  "28343": "Aircraft Communication System",
  "28244": "Aircraft Hydraulic & Flight Controls",
  "27643": "Refractories",
  "27242": "Transport RAC",
  "27142": "Fuels & Lubricants",
  "26943": "Food Chemistry",
  "26344": "Analytical Chemistry",
  "29061": "Environmental Impact Assessment (EIA) & Environmental Regulation",
  "28631": "Medical transducer and Sensors",
  "28231": "Aircraft Materials",
  "27952": "Marine Boiler & Steam Engineering",
  "27151": "Automotive Electricity, Electronics & Automation",
  "26231": "Automotive Engine System-II",
  "27831": "Leveling",
  "26332": "Industrial Chemistry",
  "27732": "Glass Plants & Equipment",
  "27973": "Marine IC Engine Overhauling and Record Keeping",
  "28063": "Estimating & Costing in Shipbuilding",
  "28364": "Propulsion",
  "29262": "Instrumentation & Control System",
  "29631": "Graphic Design-I",
  "29865": "Manufacturing Machineries",
  "27632": "Ceramic Engineering Materials-II",
  "27161": "Engine Overhauling, Inspection & Testing",
  "26964": "Food Adulteration & Toxicology",
  "26132": "Architectural Graphics",
  "26354": "Industrial Instrumentation & Process Control",
  "29854": "Leather Products Manufacturing",
  "29652": "Fabric Design",
  "29554": "Ink & Paper",
  "28354": "Aircraft Navigation System",
  "28254": "Aircraft Propellers",
  "27961": "Power System Protection",
  "27765": "Glass Industrial Safety",
  "27654": "Ceramic Fabrication and Drying",
  "27252": "Commercial & Industrial RAC",
  "26954": "Food & Beverage Products",
  "26251": "Automobile Air- Conditioning",
  "26161": "Architectural Design-V",
  "27642": "Ceramic Engineering Chemistry",
  "26142": "History of Architecture-I",
  "29842": "Tanning and Footwear Materials",
  "29542": "Safety and Maintainance",
  "28342": "Aircraft Radio and Radar",
  "28242": "Aircraft Pneumatic & Ice-Rain Protection",
  "27842": "Fundamentals of GIS",
  "27741": "Glass Engineering Chemistry",
  "26173": "Urban Planning",
  "26373": "Natural Gas & Fertilizer",
  "26973": "Food Quality Control & Assurance",
  "27171": "Service Station Operation & Estimating",
  "27373": "Remote Sensing",
  "27673": "Kiln, Furnace Design and Construction",
  "27772": "Glass Quality Control - II",
  "27976": "Applied Heat",
  "28371": "Human Factors",
  "28672": "ICU and CCUEquipment",
  "29472": "Optical Fiber Communication",
  "29571": "Color Printing-III",
  "29671": "Animation",
  "29873": "Merchandiging",
  "26356": "Industrial Production Engineering",
  "26952": "Food Preservation-II",
  "29852": "Footwear Design - II",
  "29655": "Graphic Design-III",
  "29321": "Mineralogy and Mineral Resources of Bangladesh",
  "29272": "Industrial Automation System Design",
  "29231": "Mechatronics & PLC",
  "28052": "Shipyard Practice",
  "27744": "Fuels and Combustion",
  "28362": "Electronics Instrument System",
  "26363": "Petroleum & Petrochemicals",
  "26963": "Bakery Products",
  "27663": "Ceramic Quality Control",
  "27762": "Heat Transfer & Thermodynamics",
  "29562": "Color Printing -II",
  "29661": "Desktop Publishing",
  "29862": "CAD and CAM For Footwear",
  "28262": "Helicopter Controls and Systems",
  "28021": "General Ship Knowledge",
  "28221": "Aircraft Structure & Repair",
  "26221": "Automotive Engine System-I",
  "26321": "Basic Stoichiometry",
  "26922": "Food Plant Layout & Design",
  "27121": "Power Equipment Management & Safety",
  "27622": "Ceramic Engineering Materials-I",
  "27721": "Glass engineering materials - II",
  "27821": "Basic Surveying",
  "28621": "Basic Biomedical Engineering",
  "29521": "Offset Machine Operation",
  "29822": "Materials Science and Engineering",
  "29922": "Front Office Operation-I",
  "27273": "Advance RAC",
  "28372": "Aircraft Cabin & Information System",
  "27664": "Ceramic Glaze and Colour",
  "27773": "Glass Decoration & Printing",
  "27871": "Mine Surveying",
  "27974": "Career Guideline in Maritime Sector",
  "29876": "Solid Waste Management",
  "29673": "Advanced Digital Photography",
  "29572": "Trouble Shooting Management in Printing Industry",
  "27172": "Hybrid & Electric Vehicle",
  "26974": "Confectionery Products",
  "26374": "Plastic & Polymer Technology",
  "26273": "Shop Equipment, Service Station Operation & Workshop Practice",
  "26174": "Professional Practice",
  "27863": "Hydrographic Surveying",
  "26364": "Industrial Stoichiometry & Thermodynamics",
  "26562": "Wood Processing",
  "28263": "Engineering Ethics",
  "29662": "Web Design & Development",
  "29863": "Physical Testing - II",
  "26261": "Engine Overhauling & Inspection",
  "26331": "Chemical Engineering Operation-I",
  "26921": "Food Science & Nutrition",
  "27764": "Glass Products - I",
  "27956": "Maritime Laws",
  "29311": "Basics of Petroleum and Mining Geology",
  "29654": "Packaging Design-I",
  "29856": "Leather Manufacturing - II",
  "26111": "Creativity and Concept Development",
  "29823": "Mechanical Engineering Fundamentals",
  "26311": "Chemical Engineering Fundamentals",
  "26521": "Wood Workshop Practice",
  "26911": "Food Engineering Fundamentals",
  "27611": "Geological Engineering",
  "27711": "Glass engineering materials - I",
  "27851": "Advanced GIS",
  "28211": "Basic Aerodynamics",
  "28611": "Human Anatomy and Physiology",
  "28842": "Construction Safety",
  "29011": "Basic Environmental Engineering",
  "29411": "Basics of Telecommunication",
  "29511": "Printing Basics",
  "29911": "Basics of Tourism and Hospitality",
  "26272": "Automotive Testing & Emission Control",
  "29463": "Signals and Switching System",
  "28652": "Fibre Optics and Laser in Medical Field",
  "28373": "Safety Management system and Reliability Program",
  "27965": "Marine Enviromental Science",
  "27731": "Glass Mould & Die - I",
  "27674": "Glass Manufacturing",
  "27211": "RAC Fundamental",
  "26961": "Food Engineering Operation-I",
  "26366": "Jute & Textile Technology",
  "27942": "Marine IC Engine- II",
  "29912": "Food Safety, Hygiene and Sanitation for Tourism & Hospitality",
  "26355": "Refrigeration & Cold Storage",
  "29855": "Chemical Testing",
  "29555": "Digital Design & Printing",
  "28255": "Helicopter Aerodynamics and Structures",
  "27955": "Basic Safety & Security",
  "27854": "Land Laws of Bangladesh",
  "27655": "Cement Manufacturing",
  "28273": "Aircraft Maintenance Practices",
  "26175": "Interior Design -II",
  "26241": "Automotive Body Building",
  "26375": "Corrosion Technology",
  "26975": "Food Analysis",
  "27776": "Glass Engineering Project",
  "27941": "Fluid Mechanics & Hydraulic Machinery",
  "28674": "Medical Physics and Nuclear Instruments",
  "28871": "Construction Management & Documentation",
  "29473": "Satellite Communication and RADAR",
  "29573": "Print Finishing",
  "29674": "Graphic Design-V",
  "29875": "Quality Control and Assurence",
  "29864": "Supply Chain Management",
  "29663": "Graphic Design-IV",
  "29564": "Gravure Printing",
  "29064": "Health, Safety & Environment",
  "28363": "Aircraft Electrical Power",
  "27964": "Marine Propulsion & Steering System",
  "27865": "Preapartion and Maintainces of Land Records",
  "27763": "Glass Quality Control - I",
  "27665": "Ceramic Decoration and Printing",
  "26563": "Wood Finishing",
  "26365": "Instrumental Methods of Analysis",
  "26263": "Specialized Vehicles, Two & Three Wheelers",
  "26165": "Interior Design -I",
  "26333": "Chemical Engineering Materials",
  "26551": "Design & Drawing of Furniture",
  "29531": "Graphic Materials",
  "29831": "Footwear Manufacturing - I",
  "28632": "Operating Room Equipment",
  "27832": "Survey CAD",
  "27231": "RAC Cycles and Components",
  "29031": "Water Quality Engineering",
  "26931": "Catering Management",
  "27631": "Model and Mould Fabrication-I",
  "28663": "Testing and Maintenance Biomedical Equipment",
  "28355": "Aircraft Instrument System",
  "27931": "Marine IC Engine-I",
  "27774": "Glass House Instrumentation",
  "27661": "Tiles and Sanitary Wares",
  "26955": "Food Industrial Instrumentation & Process Control",
  "26164": "Modern Architecture",
  "28061": "Ship Design"
};

function parseSubjectCodeInfo(rawSubject) {
  if (!rawSubject) return { code: '', name: 'General Subject', type: 'Theory', raw: '' };
  
  const raw = String(rawSubject).trim();
  const mCode = raw.match(/(\d{5})/);
  const code = mCode ? mCode[1] : raw;
  
  let type = 'Theory';
  const mType = raw.match(/\(([^)]+)\)/);
  if (mType) {
    const t = mType[1].toUpperCase();
    if (t.includes('T') && t.includes('P')) {
      type = 'Theory & Practical (T,P)';
    } else if (t.includes('T')) {
      type = 'Theory (T)';
    } else if (t.includes('P')) {
      type = 'Practical (P)';
    } else if (t.includes('S')) {
      type = 'Sessional (S)';
    } else {
      type = `Component (${t})`;
    }
  }

  const name = BTEB_SUBJECTS[code] || `Subject (${code})`;
  return { code, name, type, raw };
}

  const state = {
    currentTab: 'single-search',
    stats: null,
    institutes: [],
    districts: [],
    recentSearches: JSON.parse(localStorage.getItem('bteb_recent_searches') || '[]'),
    theme: localStorage.getItem('bteb_theme') || 'dark',
    offlineDb: null,
    isOfflineReady: false
  };

  // DOM Elements
    const elements = {
    // Theme & Navigation
    themeToggleBtn: document.getElementById('themeToggleBtn'),
    navTabs: document.querySelectorAll('.nav-tab'),
    tabPanels: document.querySelectorAll('.tab-panel'),

    // Single Search Form & Inputs
    searchForm: document.getElementById('searchForm'),
    rollInput: document.getElementById('rollInput'),
    clearRollBtn: document.getElementById('clearRollBtn'),
    searchSubmitBtn: document.getElementById('searchSubmitBtn'),
    quickChips: document.getElementById('quickChips'),
    recentSearchesBox: document.getElementById('recentSearchesBox'),
    recentChipsList: document.getElementById('recentChipsList'),
    clearHistoryBtn: document.getElementById('clearHistoryBtn'),

    // Result Display States
    loadingState: document.getElementById('loadingState'),
    emptyState: document.getElementById('emptyState'),
    marksheetWrapper: document.getElementById('marksheetWrapper'),
    marksheetCard: document.getElementById('marksheetCard'),
    notFoundCard: document.getElementById('notFoundCard'),
    notFoundRoll: document.getElementById('notFoundRoll'),
    notFoundMsg: document.getElementById('notFoundMsg'),

    // Marksheet Fields
    resRoll: document.getElementById('resRoll'),
    resName: document.getElementById('resName'),
    resTechnology: document.getElementById('resTechnology'),
    resRegulation: document.getElementById('resRegulation'),
    resInstitute: document.getElementById('resInstitute'),
    btnBrowseInstRolls: document.getElementById('btnBrowseInstRolls'),
    resOverallStatus: document.getElementById('resOverallStatus'),
    resFinalCgpa: document.getElementById('resFinalCgpa'),
    resLatestSem: document.getElementById('resLatestSem'),
    resRefCount: document.getElementById('resRefCount'),
    semestersGrid: document.getElementById('semestersGrid'),
    referredAlertBox: document.getElementById('referredAlertBox'),
    referredAlertDesc: document.getElementById('referredAlertDesc'),
    referredChipsList: document.getElementById('referredChipsList'),
    rescrutinyCard: document.getElementById('rescrutinyCard'),
    rescrutinySession: document.getElementById('rescrutinySession'),
    rescrutinyTableBody: document.getElementById('rescrutinyTableBody'),
    btnCopyData: document.getElementById('btnCopyData'),
    btnPrintMarksheet: document.getElementById('btnPrintMarksheet'),

    // Header Status & Mini Stats
    dbStatusText: document.getElementById('dbStatusText'),
    supabaseStatusBadge: document.getElementById('supabaseStatusBadge')
  };

  let currentSearchResult = null;
  let currentModalRolls = [];

  // =========================================================================
  // STUDENT PROFILE & COOKIE ONBOARDING CONTROLLER
  // =========================================================================
  const PROFILE_COOKIE_NAME = 'bteb_student_profile';

  function setCookie(name, value, days = 365) {
    const d = new Date();
    d.setTime(d.getTime() + (days * 24 * 60 * 60 * 1000));
    const expires = 'expires=' + d.toUTCString();
    document.cookie = `${name}=${encodeURIComponent(JSON.stringify(value))};${expires};path=/;SameSite=Lax`;
  }

  function getCookie(name) {
    const cname = name + '=';
    const decoded = decodeURIComponent(document.cookie);
    const ca = decoded.split(';');
    for (let i = 0; i < ca.length; i++) {
      let c = ca[i].trim();
      if (c.indexOf(cname) === 0) {
        try {
          return JSON.parse(c.substring(cname.length, c.length));
        } catch (e) {
          return null;
        }
      }
    }
    return null;
  }

  let studentProfile = null;
  let activeBookDept = "all";
  let activeBookSem = "all";

  function loadStudentProfile() {
    let saved = getCookie(PROFILE_COOKIE_NAME);
    if (!saved) {
      const local = localStorage.getItem(PROFILE_COOKIE_NAME);
      if (local) {
        try { saved = JSON.parse(local); } catch (e) {}
      }
    }

    if (saved && saved.technology && saved.semester) {
      studentProfile = saved;
      updateProfileUI(studentProfile);
      applyProfileFilters(studentProfile);
      return true;
    }
    return false;
  }

  function saveStudentProfile(profile) {
    studentProfile = profile;
    setCookie(PROFILE_COOKIE_NAME, profile, 365);
    localStorage.setItem(PROFILE_COOKIE_NAME, JSON.stringify(profile));
    updateProfileUI(profile);
    applyProfileFilters(profile);
  }

  function updateProfileUI(profile) {
    const badgeEl = document.getElementById('headerProfileBadge');
    const shiftEl = document.getElementById('headerProfileShift');
    const closeBtn = document.getElementById('btnCloseStudentProfileModal');

    if (badgeEl) {
      const shortTech = getShortTechName(profile.technology);
      badgeEl.textContent = `${shortTech} • ${profile.semester} Sem`;
    }
    if (shiftEl) {
      shiftEl.textContent = profile.shift.includes('1st') ? '1st Shift' : '2nd Shift';
    }
    if (closeBtn) {
      closeBtn.style.display = 'flex';
    }
  }

  function getShortTechName(tech) {
    const t = String(tech || '').toLowerCase();
    if (t.includes('computer')) return 'CST';
    if (t.includes('civil')) return 'CT';
    if (t.includes('electrical')) return 'ET';
    if (t.includes('mechanical')) return 'MT';
    if (t.includes('electronics')) return 'ENT';
    if (t.includes('mechatronics')) return 'MCT';
    if (t.includes('food')) return 'FT';
    if (t.includes('rac')) return 'RAC';
    if (t.includes('architecture')) return 'ARCH';
    return tech || 'Student';
  }

  function applyProfileFilters(profile) {
    if (!profile) return;
    const techKey = (profile.technology || '').toLowerCase();
    const semKey = profile.semester;

    // Apply to Exam Routine
    activeExamDept = techKey;
    activeExamSem = semKey;
    const examSemSelect = document.getElementById('examSemFilter');
    if (examSemSelect) examSemSelect.value = semKey;

    const deptPills = document.getElementById('examDeptPillsWrap');
    if (deptPills) {
      deptPills.querySelectorAll('.filter-pill-btn').forEach(btn => {
        const d = btn.getAttribute('data-dept');
        btn.classList.toggle('active', d === techKey);
      });
    }
    if (typeof renderExamSchedule === 'function') renderExamSchedule();

        // Apply to Books & Syllabus
    activeBooksDept = profile.technology || 'all';
    activeBooksSem = semKey || 'all';
    const bookDeptSelect = document.getElementById('booksDeptFilter');
    const bookSemSelect = document.getElementById('booksSemFilter');
    if (bookDeptSelect) bookDeptSelect.value = profile.technology || 'all';
    if (bookSemSelect) bookSemSelect.value = semKey || 'all';
    if (typeof renderBooksCatalog === 'function') renderBooksCatalog();
  }

  function syncModalSelectionUI() {
    const techVal = document.getElementById('profSelectTech').value;
    const semVal = document.getElementById('profSelectSem').value;
    const shiftVal = document.getElementById('profSelectShift').value;

    // 1. Sync Tech Cards
    document.querySelectorAll('.modern-tech-card').forEach(card => {
      const isMatch = card.getAttribute('data-tech') === techVal;
      card.classList.toggle('active', isMatch);
      if (isMatch) {
        const short = card.getAttribute('data-short');
        const techName = card.querySelector('.tech-name').textContent;
        const indLabel = document.getElementById('selectedTechLabel');
        if (indLabel) indLabel.textContent = `${techName} (${short})`;
        const chip = document.getElementById('summaryChipTech');
        if (chip) chip.textContent = `${techName} (${short})`;
      }
    });

    // 2. Sync Semester Pills
    document.querySelectorAll('.modern-sem-pill').forEach(pill => {
      const isMatch = pill.getAttribute('data-sem') === semVal;
      pill.classList.toggle('active', isMatch);
      if (isMatch) {
        const indLabel = document.getElementById('selectedSemLabel');
        if (indLabel) indLabel.textContent = `${semVal} Semester`;
        const chip = document.getElementById('summaryChipSem');
        if (chip) chip.textContent = `${semVal} Semester`;
      }
    });

    // 3. Sync Shift Cards
    document.querySelectorAll('.modern-shift-card').forEach(card => {
      const isMatch = card.getAttribute('data-shift') === shiftVal;
      card.classList.toggle('active', isMatch);
      if (isMatch) {
        const indLabel = document.getElementById('selectedShiftLabel');
        if (indLabel) indLabel.textContent = shiftVal;
        const chip = document.getElementById('summaryChipShift');
        if (chip) chip.textContent = shiftVal.includes('1st') ? '1st Shift (Morning)' : '2nd Shift (Afternoon)';
      }
    });
  }

  window.openStudentProfileModal = function(allowClose = true) {
    openStudentProfileModal(allowClose);
  };

  function openStudentProfileModal(allowClose = true) {
    const modal = document.getElementById('studentProfileModal');
    const closeBtn = document.getElementById('btnCloseStudentProfileModal');
    if (!modal) return;

    if (closeBtn) closeBtn.style.display = (allowClose && studentProfile) ? 'flex' : 'none';

    // Pre-populate with existing values if available
    if (studentProfile) {
      const techInp = document.getElementById('profSelectTech');
      const semInp = document.getElementById('profSelectSem');
      const shiftInp = document.getElementById('profSelectShift');
      if (techInp) techInp.value = studentProfile.technology || 'Computer';
      if (semInp) semInp.value = studentProfile.semester || '5th';
      if (shiftInp) shiftInp.value = studentProfile.shift || '1st Shift (Morning)';
    }

    syncModalSelectionUI();
    modal.classList.add('active');
    modal.style.display = 'flex';
  }

  window.closeStudentProfileModal = function() {
    closeStudentProfileModal();
  };

  function closeStudentProfileModal() {
    const modal = document.getElementById('studentProfileModal');
    if (modal) {
      modal.classList.remove('active');
      modal.style.display = 'none';
    }
  }

  function setupStudentProfileListeners() {
    const btnOpen = document.getElementById('btnOpenStudentProfileModal');
    const btnClose = document.getElementById('btnCloseStudentProfileModal');
    const form = document.getElementById('studentProfileForm');

    // Tech card clicks
    document.querySelectorAll('.modern-tech-card').forEach(card => {
      card.addEventListener('click', () => {
        const tech = card.getAttribute('data-tech');
        const techInp = document.getElementById('profSelectTech');
        if (techInp) techInp.value = tech;
        syncModalSelectionUI();
      });
    });

    // Semester pill clicks
    document.querySelectorAll('.modern-sem-pill').forEach(pill => {
      pill.addEventListener('click', () => {
        const sem = pill.getAttribute('data-sem');
        const semInp = document.getElementById('profSelectSem');
        if (semInp) semInp.value = sem;
        syncModalSelectionUI();
      });
    });

    // Shift card clicks
    document.querySelectorAll('.modern-shift-card').forEach(card => {
      card.addEventListener('click', () => {
        const shift = card.getAttribute('data-shift');
        const shiftInp = document.getElementById('profSelectShift');
        if (shiftInp) shiftInp.value = shift;
        syncModalSelectionUI();
      });
    });

    if (btnOpen) btnOpen.addEventListener('click', () => openStudentProfileModal(true));
    if (btnClose) btnClose.addEventListener('click', closeStudentProfileModal);

    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const profile = {
          technology: document.getElementById('profSelectTech').value,
          semester: document.getElementById('profSelectSem').value,
          shift: document.getElementById('profSelectShift').value,
          savedAt: new Date().toISOString()
        };
        saveStudentProfile(profile);
        closeStudentProfileModal();
      });
    }

    // Check first-time visit
    const hasProfile = loadStudentProfile();
    if (!hasProfile) {
      setTimeout(() => openStudentProfileModal(false), 300);
    }
  }

  // =========================================================================
  // INITIALIZATION
  // =========================================================================
  async function init() {
    setupTheme();
    setupEventListeners();
    setupStudentProfileListeners();
    renderRecentSearches();
    if (typeof initCalculator === 'function') initCalculator();
    if (typeof initExamRoutine === 'function') initExamRoutine();
    if (typeof initClassRoutine === 'function') initClassRoutine();
    if (typeof initBooksCatalog === 'function') initBooksCatalog();
    if (typeof initNotices === 'function') initNotices();

    // Check URL parameters for direct search (e.g. index.html?roll=700014)
    const urlParams = new URLSearchParams(window.location.search);
    const initialRoll = urlParams.get('roll');

    // Load Metadata and Stats
    await loadInitialData();

    if (initialRoll) {
      elements.rollInput.value = initialRoll;
      executeSearch(initialRoll);
    }
  }

  // =========================================================================
  // THEME MANAGEMENT
  // =========================================================================
  function setupTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
    elements.themeToggleBtn.addEventListener('click', () => {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', state.theme);
      localStorage.setItem('bteb_theme', state.theme);
    });
  }

  // =========================================================================
  // DATA LOADING (API / OFFLINE FALLBACK)
  // =========================================================================
  async function loadInitialData() {
    try {
      // 1. Try fetching from server API
      const statsRes = await fetch('/api/stats');
      if (statsRes.ok) {
        state.stats = await statsRes.json();
        updateStatsUI(state.stats);

        const instRes = await fetch('/api/institutes');
        if (instRes.ok) {
          const instData = await instRes.json();
          state.institutes = instData.institutes;
          populateDistrictFilter();
          renderInstitutesGrid();
          renderTopInstitutes();
        }
        return;
      }
    } catch (e) {
      console.log('Backend API not reachable. Loading standalone JSON fallback...');
    }

    // 2. Offline / Standalone JSON Fallback
    try {
      const resp = await fetch('summary_stats.json');
      if (resp.ok) {
        state.stats = await resp.json();
        updateStatsUI(state.stats);
      }
      const instResp = await fetch('institutes_db.json');
      if (instResp.ok) {
        state.institutes = await instResp.json();
        populateDistrictFilter();
        renderInstitutesGrid();
        renderTopInstitutes();
      }
    } catch (err) {
      console.warn('Could not load summary stats json:', err);
    }
  }

  function updateStatsUI(stats) {
    if (!stats) return;
    const totalRecs = (stats.total_records || 230787).toLocaleString();
    const uniqueStd = (stats.unique_students || 182860).toLocaleString();
    const withGpa = (stats.students_with_gpas || 102257).toLocaleString();
    const totalInst = (stats.total_institutes || 492).toLocaleString();

    if (elements.dbStatusText) elements.dbStatusText.textContent = `${totalRecs} Records`;
    if (elements.statTotalUnique) elements.statTotalUnique.textContent = uniqueStd;
    if (elements.statTotalWithGpa) elements.statTotalWithGpa.textContent = withGpa;
    if (elements.statTotalInsts) elements.statTotalInsts.textContent = totalInst;

    if (elements.kpiTotalRecords) elements.kpiTotalRecords.textContent = totalRecs;
    if (elements.kpiUniqueStudents) elements.kpiUniqueStudents.textContent = uniqueStd;
    if (elements.kpiWithGpa) elements.kpiWithGpa.textContent = withGpa;
    if (elements.kpiTotalInstitutes) elements.kpiTotalInstitutes.textContent = totalInst;

    // Render Analytics Charts
    renderSessionBars();
    renderDistrictBars(stats.district_breakdown);
  }

  // =========================================================================
  // EVENT LISTENERS & NAVIGATION
  // =========================================================================
  function setupEventListeners() {
    // Nav Tab Switcher
    elements.navTabs.forEach(tab => {
      tab.addEventListener('click', () => {
        const targetTab = tab.getAttribute('data-tab');
        switchMainTab(targetTab);
      });
    });

    // Roll Input formatting & debounce search
    let debounceTimer;
    elements.rollInput.addEventListener('input', e => {
      const val = e.target.value.replace(/\D/g, '').slice(0, 6);
      e.target.value = val;
      elements.clearRollBtn.style.display = val.length > 0 ? 'block' : 'none';

      clearTimeout(debounceTimer);
      if (val.length === 6) {
        debounceTimer = setTimeout(() => executeSearch(val), 200);
      }
    });

    elements.clearRollBtn.addEventListener('click', () => {
      elements.rollInput.value = '';
      elements.clearRollBtn.style.display = 'none';
      elements.rollInput.focus();
      showInitialState();
    });

    elements.searchForm.addEventListener('submit', e => {
      e.preventDefault();
      const val = elements.rollInput.value.trim();
      if (val) executeSearch(val);
    });

    // Quick Chips click
    elements.quickChips.addEventListener('click', e => {
      const chip = e.target.closest('.chip-btn');
      if (chip) {
        const roll = chip.getAttribute('data-roll');
        elements.rollInput.value = roll;
        elements.clearRollBtn.style.display = 'block';
        executeSearch(roll);
      }
    });

    // Clear history
    elements.clearHistoryBtn.addEventListener('click', () => {
      state.recentSearches = [];
      localStorage.removeItem('bteb_recent_searches');
      renderRecentSearches();
    if (typeof initCalculator === 'function') initCalculator();
    if (typeof initExamRoutine === 'function') initExamRoutine();
    if (typeof initClassRoutine === 'function') initClassRoutine();
    if (typeof initBooksCatalog === 'function') initBooksCatalog();
    if (typeof initNotices === 'function') initNotices();
    });

    // Marksheet copy summary
    if (elements.btnCopyData) elements.btnCopyData.addEventListener('click', copySummaryToClipboard);

    // Safe guards
    if (elements.btnBrowseInstRolls) {
      elements.btnBrowseInstRolls.addEventListener('click', () => {
        if (currentSearchResult) {
          openInstituteModal(currentSearchResult.institute, currentSearchResult.institute_code);
        }
      });
    }

    if (elements.btnSampleBulk) {
      elements.btnSampleBulk.addEventListener('click', loadBulkSampleData);
      elements.btnClearBulk.addEventListener('click', () => {
        elements.bulkInputText.value = '';
        elements.bulkResultsArea.style.display = 'none';
      });
      elements.btnExecuteBulk.addEventListener('click', executeBulkSearch);
      elements.btnExportBulkCsv.addEventListener('click', exportBulkCsv);
      elements.btnExportBulkJson.addEventListener('click', exportBulkJson);
    }

    if (elements.instSearchInput && elements.districtFilterSelect) {
      elements.instSearchInput.addEventListener('input', filterInstitutes);
      elements.districtFilterSelect.addEventListener('change', filterInstitutes);
    }

    if (elements.btnCloseInstModal && elements.instModal) {
      elements.btnCloseInstModal.addEventListener('click', () => {
        elements.instModal.style.display = 'none';
      });
      elements.instModal.addEventListener('click', e => {
        if (e.target === elements.instModal) elements.instModal.style.display = 'none';
      });
    }

    // Sync & Upload Listeners
    if (elements.triggerCloudSyncBtn) {
      elements.triggerCloudSyncBtn.addEventListener('click', handleTriggerCloudSync);
    }
    if (elements.refreshCloudCountsBtn) {
      elements.refreshCloudCountsBtn.addEventListener('click', fetchSupabaseStatus);
    }
    if (elements.dropzoneTrigger && elements.resultFileInput) {
      elements.dropzoneTrigger.addEventListener('click', () => elements.resultFileInput.click());
      elements.resultFileInput.addEventListener('change', (e) => {
        if (e.target.files && e.target.files[0]) {
          handleFileUpload(e.target.files[0]);
        }
      });
    }
    if (elements.resultDropzone) {
      ['dragenter', 'dragover'].forEach(eventName => {
        elements.resultDropzone.addEventListener(eventName, (e) => {
          e.preventDefault();
          e.stopPropagation();
          elements.resultDropzone.classList.add('dragover');
        });
      });
      ['dragleave', 'drop'].forEach(eventName => {
        elements.resultDropzone.addEventListener(eventName, (e) => {
          e.preventDefault();
          e.stopPropagation();
          elements.resultDropzone.classList.remove('dragover');
        });
      });
      elements.resultDropzone.addEventListener('drop', (e) => {
        if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
          handleFileUpload(e.dataTransfer.files[0]);
        }
      });
    }
  }

  function switchTabLegacy(tabId) {
    state.currentTab = tabId;
    elements.navTabs.forEach(t => {
      t.classList.toggle('active', t.getAttribute('data-tab') === tabId);
    });

    const panelIdMap = {
      'single-search': 'panelSingleSearch',
      'bulk-search': 'panelBulkSearch',
      'institutes': 'panelInstitutes',
      'analytics': 'panelAnalytics',
      'sync-upload': 'sync-upload-view'
    };

    const targetPanelId = panelIdMap[tabId];
    elements.tabPanels.forEach(panel => {
      const isTarget = panel.id === targetPanelId;
      panel.style.display = isTarget ? 'block' : 'none';
      if (isTarget) panel.classList.add('active');
    });

    if (tabId === 'sync-upload') {
      fetchSupabaseStatus();
    }
  }

  async function fetchSupabaseStatus() {
    if (elements.refreshCloudCountsBtn) {
      elements.refreshCloudCountsBtn.disabled = true;
      elements.refreshCloudCountsBtn.innerHTML = '<span>Refreshing...</span>';
    }
    try {
      const res = await fetch('/api/supabase-status');
      if (res.ok) {
        const data = await res.json();
        if (data.connected && data.counts) {
          if (elements.supabaseInstCount) elements.supabaseInstCount.textContent = (data.counts.institutes || 492).toLocaleString();
          if (elements.supabaseCandCount) elements.supabaseCandCount.textContent = (data.counts.candidates || 182860).toLocaleString();
          if (elements.supabaseSemCount) elements.supabaseSemCount.textContent = (data.counts.semester_results || 175790).toLocaleString();
          if (elements.supabaseResCount) elements.supabaseResCount.textContent = (data.counts.rescrutiny_records || 54997).toLocaleString();
        }
      }
    } catch (e) {
      console.warn('Could not refresh Supabase status:', e);
    } finally {
      if (elements.refreshCloudCountsBtn) {
        elements.refreshCloudCountsBtn.disabled = false;
        elements.refreshCloudCountsBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 4v6h6M23 20v-6h-6M20.49 9A9 9 0 0 0 5.64 5.64L1 10m22 4l-4.64 4.36A9 9 0 0 1 3.51 15"/></svg><span>Refresh Metrics</span>';
      }
    }
  }

  async function handleTriggerCloudSync() {
    if (elements.triggerCloudSyncBtn) {
      elements.triggerCloudSyncBtn.disabled = true;
      elements.triggerCloudSyncBtn.innerHTML = '<span>Syncing to Cloud...</span>';
    }
    try {
      const res = await fetch('/api/sync-supabase', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        alert(data.message || 'Supabase cloud synchronization started in background!');
        setTimeout(fetchSupabaseStatus, 3000);
      }
    } catch (e) {
      alert('Error triggering sync: ' + e.message);
    } finally {
      if (elements.triggerCloudSyncBtn) {
        elements.triggerCloudSyncBtn.disabled = false;
        elements.triggerCloudSyncBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/></svg><span>Sync All to Supabase</span>';
      }
    }
  }

  async function handleFileUpload(file) {
    if (!file) return;
    if (elements.uploadProgressWrap) elements.uploadProgressWrap.style.display = 'flex';
    if (elements.uploadProgressBar) elements.uploadProgressBar.style.width = '20%';
    if (elements.uploadProgressStatus) elements.uploadProgressStatus.textContent = `Reading ${file.name}...`;
    if (elements.uploadFeedback) elements.uploadFeedback.style.display = 'none';

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        if (elements.uploadProgressBar) elements.uploadProgressBar.style.width = '50%';
        if (elements.uploadProgressStatus) elements.uploadProgressStatus.textContent = `Uploading & Merging Records...`;
        
        const content = JSON.parse(e.target.result);
        const res = await fetch('/api/upload-json', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(content)
        });

        if (elements.uploadProgressBar) elements.uploadProgressBar.style.width = '100%';
        if (res.ok) {
          const respData = await res.json();
          if (elements.uploadFeedback) {
            elements.uploadFeedback.className = 'upload-feedback success';
            elements.uploadFeedback.style.display = 'block';
            elements.uploadFeedback.textContent = respData.message || 'Upload successful!';
          }
          if (elements.uploadProgressStatus) elements.uploadProgressStatus.textContent = 'Upload & Cloud Sync Completed!';
          setTimeout(fetchSupabaseStatus, 2000);
        } else {
          throw new Error('Upload failed with status ' + res.status);
        }
      } catch (err) {
        if (elements.uploadFeedback) {
          elements.uploadFeedback.className = 'upload-feedback error';
          elements.uploadFeedback.style.display = 'block';
          elements.uploadFeedback.textContent = 'Error parsing or uploading file: ' + err.message;
        }
        if (elements.uploadProgressStatus) elements.uploadProgressStatus.textContent = 'Failed';
      }
    };
    reader.readAsText(file);
  }

  // =========================================================================
  // ROLL SEARCH LOGIC
  // =========================================================================
  async function executeSearch(roll) {
    roll = roll.trim();
    if (!roll) return;

    showLoadingState();
    saveRecentSearch(roll);

    try {
      // 1. Try Backend API
      const response = await fetch(`/api/search?roll=${encodeURIComponent(roll)}`);
      if (response.ok || response.status === 404) {
        const json = await response.json();
        if (json.found && json.data) {
          renderResultFound(json.data);
          return;
        } else {
          renderNotFound(roll, json.message, json.suggestions);
          return;
        }
      }
    } catch (e) {
      console.log('Backend search failed, using standalone offline search...');
    }

    // 2. Standalone Offline Search (loads compact DB if needed)
    try {
      if (!state.offlineDb) {
        const resFull = await fetch('results_db.json');
        if (resFull.ok) {
          state.offlineDb = await resFull.json();
        } else {
          const resCompact = await fetch('results_compact.json');
          state.offlineDb = await resCompact.json();
        }
      }

      if (state.offlineDb && state.offlineDb[roll]) {
        renderResultFound(state.offlineDb[roll]);
        return;
      }

      renderNotFound(roll, 'Candidate roll not found in official examination database.');
    } catch (err) {
      renderNotFound(roll, 'Unable to query offline database.');
    }
  }

    function showInitialState() {
    if (elements.emptyState) elements.emptyState.style.display = 'block';
    if (elements.loadingState) elements.loadingState.style.display = 'none';
    if (elements.marksheetWrapper) elements.marksheetWrapper.style.display = 'none';
    if (elements.notFoundCard) elements.notFoundCard.style.display = 'none';
  }

  function showLoadingState() {
    if (elements.emptyState) elements.emptyState.style.display = 'none';
    if (elements.loadingState) elements.loadingState.style.display = 'block';
    if (elements.marksheetWrapper) elements.marksheetWrapper.style.display = 'none';
    if (elements.notFoundCard) elements.notFoundCard.style.display = 'none';
  }

  function renderResultFound(data) {
    currentSearchResult = data;
    if (elements.emptyState) elements.emptyState.style.display = 'none';
    if (elements.loadingState) elements.loadingState.style.display = 'none';
    if (elements.notFoundCard) elements.notFoundCard.style.display = 'none';
    if (elements.marksheetWrapper) elements.marksheetWrapper.style.display = 'block';

    // 1. Header Details
    if (elements.resRoll) elements.resRoll.textContent = data.roll || '000000';
    if (elements.resName) elements.resName.textContent = data.student_name || data.name || 'Registered Candidate';
    if (elements.resTechnology) elements.resTechnology.textContent = data.technology || 'Diploma in Engineering';
    if (elements.resRegulation) elements.resRegulation.textContent = `${data.regulation || 2022} Regulation (${data.session || '2022-2023'})`;
    if (elements.resInstitute) elements.resInstitute.textContent = `${data.institute || 'Polytechnic Institute'} (${data.institute_code || 'BTEB'})`;

    // 2. Academic Summary KPIs
    const isPassed = (data.overall_status || '').includes('PASSED');
    const isReferred = (data.overall_status || '').includes('REFERRED');

    if (elements.resOverallStatus) {
      elements.resOverallStatus.textContent = isPassed ? 'PASSED' : isReferred ? 'REFERRED' : (data.overall_status || 'VERIFIED');
      elements.resOverallStatus.className = `kpi-val ${isPassed ? 'status-passed' : isReferred ? 'status-referred' : ''}`;
    }

    if (elements.resFinalCgpa) {
      if (data.cgpa !== null && data.cgpa !== undefined) {
        elements.resFinalCgpa.textContent = Number(data.cgpa).toFixed(2);
        elements.resFinalCgpa.style.color = '#10b981';
      } else {
        elements.resFinalCgpa.textContent = 'Enrolled / Incomplete';
        elements.resFinalCgpa.style.color = 'var(--text-muted)';
      }
    }

    if (elements.resLatestSem) {
      elements.resLatestSem.textContent = data.latest_semester ? `${data.latest_semester} Semester` : '8th Semester';
    }

    const refCount = Array.isArray(data.referred_subjects) ? data.referred_subjects.length : 0;
    if (elements.resRefCount) {
      elements.resRefCount.textContent = refCount === 0 ? 'None (0)' : `${refCount} Subject(s)`;
      elements.resRefCount.className = `kpi-val ${refCount === 0 ? 'ref-count-zero' : 'status-referred'}`;
    }

    // 3. Semester Breakdown Grid
    renderSemestersGrid(data);

    // 4. Referred Alert Box
    if (elements.referredAlertBox) {
      if (refCount > 0) {
        elements.referredAlertBox.style.display = 'flex';
        if (elements.referredAlertDesc) {
          elements.referredAlertDesc.textContent = `Candidate has ${refCount} pending referred subject(s) requiring re-examination.`;
        }
        if (elements.referredChipsList) {
          elements.referredChipsList.innerHTML = data.referred_subjects.map(s => `
            <span class="ref-subject-chip">⚠️ ${s}</span>
          `).join('');
        }
      } else {
        elements.referredAlertBox.style.display = 'none';
      }
    }

    // 5. Re-scrutiny Card
    if (elements.rescrutinyCard) {
      if (Array.isArray(data.rescrutiny) && data.rescrutiny.length > 0) {
        elements.rescrutinyCard.style.display = 'block';
        if (elements.rescrutinyTableBody) {
          elements.rescrutinyTableBody.innerHTML = data.rescrutiny.map(r => `
            <tr>
              <td style="font-weight:700;">${r.semester || 'Semester'}</td>
              <td style="font-family:var(--font-mono); font-weight:700; color:#10b981;">${r.subject_code || '-'}</td>
              <td>${r.subject_name || 'Subject'}</td>
              <td><span class="badge-prev">${r.previous_result || 'Failed'}</span></td>
              <td><span class="badge-final">${r.final_result || r.changed_result || 'Passed'}</span></td>
            </tr>
          `).join('');
        }
      } else {
        elements.rescrutinyCard.style.display = 'none';
      }
    }

    // Scroll smoothly into view
    if (elements.marksheetWrapper) {
      elements.marksheetWrapper.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

    function renderSemestersGrid(data) {
    if (!elements.semestersGrid) return;

    let cardsHtml = '';
    let totalWeightedScore = 0;
    let totalCompletedWeight = 0;
    const weights2022 = [5, 5, 5, 10, 15, 20, 25, 15];

    for (let sem = 1; sem <= 8; sem++) {
      const gpa = extractSemesterGpa(data, sem);
      const hasGpa = (gpa !== null && gpa !== undefined && gpa !== '');
      const isNum = !isNaN(parseFloat(gpa));
      const gpaVal = isNum ? parseFloat(gpa) : null;
      const gpaFormatted = gpaVal !== null ? gpaVal.toFixed(2) : (gpa || '—');

      if (gpaVal !== null && sem <= 8) {
        totalWeightedScore += gpaVal * weights2022[sem - 1];
        totalCompletedWeight += weights2022[sem - 1];
      }

      cardsHtml += `
        <div class="semester-box ${hasGpa ? 'completed' : 'pending'}">
          <div class="sem-box-header">
            <span class="sem-badge">${sem}${getOrdinalSuffix(sem)} Semester</span>
            <span class="sem-status-dot ${hasGpa ? 'active' : ''}"></span>
          </div>
          <div class="sem-gpa-val ${hasGpa ? 'has-gpa' : ''}">${hasGpa ? gpaFormatted : 'Pending'}</div>
          <div class="sem-status-lbl">${hasGpa ? 'GPA ACHIEVED' : 'NOT EXAMINED'}</div>
        </div>
      `;
    }

    elements.semestersGrid.innerHTML = cardsHtml;

    // Calculate/Format Final CGPA
    if (elements.resFinalCgpa) {
      if (data.cgpa !== null && data.cgpa !== undefined && !isNaN(parseFloat(data.cgpa))) {
        elements.resFinalCgpa.textContent = parseFloat(data.cgpa).toFixed(2);
        elements.resFinalCgpa.className = 'kpi-val cgpa-highlight';
      } else if (totalCompletedWeight > 0) {
        const currentWeightedCgpa = (totalWeightedScore / totalCompletedWeight).toFixed(2);
        elements.resFinalCgpa.textContent = `${currentWeightedCgpa} (${totalCompletedWeight}% done)`;
        elements.resFinalCgpa.className = 'kpi-val cgpa-highlight';
      } else {
        elements.resFinalCgpa.textContent = 'Enrolled / Incomplete';
        elements.resFinalCgpa.className = 'kpi-val';
      }
    }
  }

  function extractSemesterGpa(data, sem) {
    if (!data) return null;
    const semNumStr = String(sem);
    const semKey = `${sem}th`;

    // 1. Direct from semester_gpas
    if (data.semester_gpas && typeof data.semester_gpas === 'object') {
      if (data.semester_gpas[semNumStr] !== undefined) return data.semester_gpas[semNumStr];
      if (data.semester_gpas[semKey] !== undefined) return data.semester_gpas[semKey];
      if (data.semester_gpas[sem] !== undefined) return data.semester_gpas[sem];
    }

    // 2. Direct from gpas
    if (data.gpas && typeof data.gpas === 'object') {
      if (data.gpas[semNumStr] !== undefined) return data.gpas[semNumStr];
      if (data.gpas[semKey] !== undefined) return data.gpas[semKey];
      if (data.gpas[sem] !== undefined) return data.gpas[sem];
    }

    // 3. Search in semester_results list
    if (Array.isArray(data.semester_results)) {
      for (const res of data.semester_results) {
        if (res && res.gpas && typeof res.gpas === 'object') {
          if (res.gpas[semNumStr] !== undefined) return res.gpas[semNumStr];
          if (res.gpas[semKey] !== undefined) return res.gpas[semKey];
          if (res.gpas[sem] !== undefined) return res.gpas[sem];
        }
        if (res && res.semester === semKey && res.gpa !== undefined) {
          return res.gpa;
        }
      }
    }

    return null;
  }

  function getOrdinalSuffix(n) {
    const s = ["th", "st", "nd", "rd"];
    const v = n % 100;
    return s[(v - 20) % 10] || s[v] || s[0];
  }

  function renderNotFound(roll, message = 'Roll not found in published examination database.', suggestions = []) {
    if (elements.emptyState) elements.emptyState.style.display = 'none';
    if (elements.loadingState) elements.loadingState.style.display = 'none';
    if (elements.marksheetWrapper) elements.marksheetWrapper.style.display = 'none';
    if (elements.notFoundCard) {
      elements.notFoundCard.style.display = 'block';
      if (elements.notFoundRoll) elements.notFoundRoll.textContent = roll;
      if (elements.notFoundMsg) elements.notFoundMsg.textContent = message || `No published result record found for roll ${roll}.`;
    }

    const suggestionsBox = document.getElementById('suggestionsBox');
    const suggestionChips = document.getElementById('suggestionChips');
    if (suggestionsBox && suggestionChips) {
      if (suggestions && suggestions.length > 0) {
        suggestionsBox.style.display = 'block';
        suggestionChips.innerHTML = '';
        suggestions.forEach(s => {
          const btn = document.createElement('button');
          btn.className = 'chip-btn';
          btn.textContent = s;
          btn.addEventListener('click', () => {
            if (elements.rollInput) elements.rollInput.value = s;
            executeSearch(s);
          });
          suggestionChips.appendChild(btn);
        });
      } else {
        suggestionsBox.style.display = 'none';
      }
    }
  }

  // =========================================================================
  // RECENT SEARCHES
  // =========================================================================
  function saveRecentSearch(roll) {
    if (!state.recentSearches.includes(roll)) {
      state.recentSearches.unshift(roll);
      if (state.recentSearches.length > 8) state.recentSearches.pop();
      localStorage.setItem('bteb_recent_searches', JSON.stringify(state.recentSearches));
      renderRecentSearches();
    if (typeof initCalculator === 'function') initCalculator();
    if (typeof initExamRoutine === 'function') initExamRoutine();
    if (typeof initClassRoutine === 'function') initClassRoutine();
    if (typeof initBooksCatalog === 'function') initBooksCatalog();
    if (typeof initNotices === 'function') initNotices();
    }
  }

  function renderRecentSearches() {
    if (state.recentSearches.length === 0) {
      elements.recentSearchesBar.style.display = 'none';
      return;
    }
    elements.recentSearchesBar.style.display = 'flex';
    elements.recentChips.innerHTML = '';
    state.recentSearches.forEach(roll => {
      const btn = document.createElement('button');
      btn.className = 'chip-btn';
      btn.textContent = roll;
      btn.addEventListener('click', () => {
        elements.rollInput.value = roll;
        elements.clearRollBtn.style.display = 'block';
        executeSearch(roll);
      });
      elements.recentChips.appendChild(btn);
    });
  }

  // =========================================================================
  // CLIPBOARD COPY
  // =========================================================================
  function copySummaryToClipboard() {
    if (!currentSearchResult) return;
    const s = currentSearchResult;
    const gpaLines = Object.entries(s.semester_gpas || {}).map(([sem, g]) => `Semester ${sem}: ${g}`).join('\n');
    const text = `=== BTEB DIPLOMA RESULT TRANSCRIPT ===
Roll: ${s.roll}
Institute: ${s.institute} (Code: ${s.institute_code || 'N/A'})
District: ${s.district}
Overall Status: ${s.overall_status}
${s.cgpa ? `Final CGPA: ${Number(s.cgpa).toFixed(2)}\n` : ''}Semester GPAs:
${gpaLines || 'Evaluated in Board Examinations'}
${s.referred_subjects && s.referred_subjects.length > 0 ? `Referred Subjects: ${s.referred_subjects.join(', ')}\n` : ''}Verified via BTEB Result Portal`;

    navigator.clipboard.writeText(text).then(() => {
      const originalText = elements.btnCopyData.innerHTML;
      elements.btnCopyData.innerHTML = `<span>✓ Copied to Clipboard!</span>`;
      setTimeout(() => elements.btnCopyData.innerHTML = originalText, 2000);
    });
  }

  // =========================================================================
  // BULK SEARCH LOGIC
  // =========================================================================
  function loadBulkSampleData() {
    elements.bulkInputText.value = `700014, 500021, 200027, 300010, 200012, 200013, 234058, 270381, 686411, 800011, 838776, 400132, 999999`;
  }

  async function executeBulkSearch() {
    const rawText = elements.bulkInputText.value.trim();
    if (!rawText) return;

    const rolls = Array.from(new Set(rawText.split(/[\s,;\n]+/).filter(r => /^\d{6}$/.test(r))));
    if (rolls.length === 0) {
      alert('Please enter at least one valid 6-digit roll number.');
      return;
    }

    elements.bulkResultsArea.style.display = 'block';
    elements.bulkTableBody.innerHTML = `<tr><td colspan="9" style="text-align: center; padding: 2rem;">Searching ${rolls.length} roll numbers...</td></tr>`;

    let bulkData = null;

    // Try API
    try {
      const res = await fetch('/api/bulk-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rolls: rolls })
      });
      if (res.ok) {
        bulkData = await res.json();
      }
    } catch (e) {
      console.log('Bulk API failed, falling back to local lookup...');
    }

    // Local lookup fallback
    if (!bulkData && state.offlineDb) {
      const results = [];
      let foundCount = 0;
      rolls.forEach(r => {
        if (state.offlineDb[r]) {
          const item = state.offlineDb[r];
          results.push({
            roll: r,
            found: true,
            status: item.overall_status || 'PASSED',
            cgpa: item.cgpa,
            semester_gpas: item.semester_gpas || {},
            referred_subjects: item.referred_subjects || [],
            institute: item.institute,
            institute_code: item.institute_code,
            district: item.district
          });
          foundCount++;
        } else {
          results.push({
            roll: r,
            found: false,
            status: 'NOT FOUND'
          });
        }
      });
      bulkData = {
        total_queried: rolls.length,
        found_count: foundCount,
        not_found_count: rolls.length - foundCount,
        results: results
      };
    }

    if (!bulkData) {
      elements.bulkTableBody.innerHTML = `<tr><td colspan="9" style="text-align:center;color:#f43f5e;">Unable to complete bulk search.</td></tr>`;
      return;
    }

    // Render Results
    elements.bulkTotalCount.textContent = bulkData.total_queried;
    elements.bulkFoundCount.textContent = bulkData.found_count;
    elements.bulkNotFoundCount.textContent = bulkData.not_found_count;

    elements.bulkTableBody.innerHTML = '';
    bulkData.results.forEach((row, i) => {
      const tr = document.createElement('tr');
      const isPassed = row.found && row.status.includes('PASSED');
      const isRef = row.found && row.status.includes('REFERRED');

      let gpaStr = '—';
      if (row.cgpa) gpaStr = `CGPA: ${Number(row.cgpa).toFixed(2)}`;
      else if (row.semester_gpas && Object.keys(row.semester_gpas).length > 0) {
        gpaStr = Object.entries(row.semester_gpas).map(([s, g]) => `S${s}:${typeof g === 'number' ? g.toFixed(2) : g}`).join(', ');
      }

      const refSubs = row.referred_subjects && row.referred_subjects.length > 0
        ? row.referred_subjects.join(', ')
        : '—';

      tr.innerHTML = `
        <td>${i + 1}</td>
        <td class="table-roll-cell">${row.roll}</td>
        <td>${row.found ? `<span class="${isPassed ? 'badge-found' : isRef ? 'badge-referred' : 'badge-found'}">${row.status}</span>` : '<span class="badge-notfound">NOT FOUND</span>'}</td>
        <td><strong>${gpaStr}</strong></td>
        <td>${row.institute || '—'}</td>
        <td>${row.institute_code || '—'}</td>
        <td>${row.district || '—'}</td>
        <td style="color: ${refSubs !== '—' ? '#f59e0b' : 'inherit'};">${refSubs}</td>
        <td>${row.found ? `<button class="btn-sm" onclick="window.viewRoll('${row.roll}')">View</button>` : '—'}</td>
      `;
      elements.bulkTableBody.appendChild(tr);
    });
  }

  window.viewRoll = function (roll) {
    switchTab('single-search');
    elements.rollInput.value = roll;
    elements.clearRollBtn.style.display = 'block';
    executeSearch(roll);
  };

  function exportBulkCsv() {
    const rows = Array.from(elements.bulkTableBody.querySelectorAll('tr'));
    if (rows.length === 0) return;
    let csv = 'Roll,Status,GPA/CGPA,Institute,Code,District,Referred\n';
    rows.forEach(r => {
      const cols = r.querySelectorAll('td');
      if (cols.length >= 8) {
        const line = [
          cols[1].textContent.trim(),
          `"${cols[2].textContent.trim()}"`,
          `"${cols[3].textContent.trim()}"`,
          `"${cols[4].textContent.trim()}"`,
          cols[5].textContent.trim(),
          cols[6].textContent.trim(),
          `"${cols[7].textContent.trim()}"`
        ].join(',');
        csv += line + '\n';
      }
    });
    downloadBlob(csv, 'bteb_bulk_results.csv', 'text/csv');
  }

  function exportBulkJson() {
    const rows = Array.from(elements.bulkTableBody.querySelectorAll('tr'));
    if (rows.length === 0) return;
    const list = [];
    rows.forEach(r => {
      const cols = r.querySelectorAll('td');
      if (cols.length >= 8) {
        list.push({
          roll: cols[1].textContent.trim(),
          status: cols[2].textContent.trim(),
          gpa: cols[3].textContent.trim(),
          institute: cols[4].textContent.trim(),
          institute_code: cols[5].textContent.trim(),
          district: cols[6].textContent.trim(),
          referred: cols[7].textContent.trim()
        });
      }
    });
    downloadBlob(JSON.stringify(list, null, 2), 'bteb_bulk_results.json', 'application/json');
  }

  function downloadBlob(content, filename, type) {
    const blob = new Blob([content], { type: type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  // =========================================================================
  // INSTITUTES DIRECTORY & EXPLORER
  // =========================================================================
  function populateDistrictFilter() {
    if (!elements.districtFilterSelect) return;
    const districts = new Set();
    state.institutes.forEach(inst => {
      if (inst.district) districts.add(inst.district);
    });
    const sorted = Array.from(districts).sort();
    elements.districtFilterSelect.innerHTML = '<option value="">All Districts (64)</option>';
    sorted.forEach(d => {
      const opt = document.createElement('option');
      opt.value = d;
      opt.textContent = `${d} District`;
      elements.districtFilterSelect.appendChild(opt);
    });
  }

  function renderInstitutesGrid(instList = state.institutes) {
    if (!elements.institutesGrid) return;
    elements.institutesGrid.innerHTML = '';
    const displayList = instList.slice(0, 60);

    displayList.forEach(inst => {
      const card = document.createElement('div');
      card.className = 'inst-card';
      const sems = inst.semesters_present && inst.semesters_present.length > 0
        ? inst.semesters_present.join(', ')
        : 'All Semesters';

      card.innerHTML = `
        <div class="inst-card-content">
          <div class="inst-card-header">
            <span class="inst-card-code">${inst.code ? 'CODE: ' + inst.code : 'POLYTECHNIC'}</span>
            <span class="inst-card-district">${inst.district || 'Bangladesh'}</span>
          </div>
          <div class="inst-card-title">${inst.name}</div>
        </div>
        <div class="inst-card-footer">
          <div class="inst-card-total"><strong>${(inst.total_rolls || 0).toLocaleString()}</strong> Candidates</div>
          <div class="inst-card-sessions">Sem: ${sems}</div>
        </div>
      `;
      card.addEventListener('click', () => openInstituteModal(inst.name, inst.code));
      elements.institutesGrid.appendChild(card);
    });
  }

  function filterInstitutes() {
    const query = elements.instSearchInput.value.toLowerCase().trim();
    const district = elements.districtFilterSelect.value.toLowerCase().trim();

    const filtered = state.institutes.filter(inst => {
      const matchDistrict = !district || (inst.district && inst.district.toLowerCase() === district);
      const matchQuery = !query ||
        inst.name.toLowerCase().includes(query) ||
        (inst.code && inst.code.toLowerCase().includes(query)) ||
        (inst.district && inst.district.toLowerCase().includes(query));
      return matchDistrict && matchQuery;
    });

    renderInstitutesGrid(filtered);
  }

  async function openInstituteModal(instName, instCode) {
    elements.modalInstTitle.textContent = instName;
    elements.modalInstCode.textContent = instCode ? `CODE: ${instCode}` : 'BTEB AFFILIATED';
    elements.modalRollsList.innerHTML = 'Loading candidate rolls...';
    elements.instModal.style.display = 'flex';

    try {
      const res = await fetch(`/api/institute/rolls?name=${encodeURIComponent(instName)}&code=${encodeURIComponent(instCode || '')}`);
      if (res.ok) {
        const data = await res.json();
        currentModalRolls = data.rolls || [];
        elements.modalRollsCount.textContent = currentModalRolls.length.toLocaleString();
        renderModalRolls(currentModalRolls);
        return;
      }
    } catch (e) {}

    // Offline fallback
    if (state.offlineDb) {
      const matches = [];
      const instNameLower = instName.toLowerCase();
      for (const [r, val] of Object.entries(state.offlineDb)) {
        if (val.institute && val.institute.toLowerCase() === instNameLower) {
          matches.push(r);
        }
      }
      currentModalRolls = matches;
      elements.modalRollsCount.textContent = matches.length.toLocaleString();
      renderModalRolls(matches);
    }
  }

  function renderModalRolls(rolls) {
    elements.modalRollsList.innerHTML = '';
    const slice = rolls.slice(0, 300);
    slice.forEach(r => {
      const chip = document.createElement('button');
      chip.className = 'modal-roll-chip';
      chip.textContent = r;
      chip.addEventListener('click', () => {
        elements.instModal.style.display = 'none';
        window.viewRoll(r);
      });
      elements.modalRollsList.appendChild(chip);
    });
    if (rolls.length > 300) {
      const extra = document.createElement('span');
      extra.style.fontSize = '0.78rem';
      extra.style.color = '#94a3b8';
      extra.style.padding = '0.5rem';
      extra.textContent = `+ ${(rolls.length - 300).toLocaleString()} more rolls. Use filter above to narrow down.`;
      elements.modalRollsList.appendChild(extra);
    }
  }

  function filterModalRolls(query) {
    const filtered = currentModalRolls.filter(r => r.includes(query));
    renderModalRolls(filtered);
  }

  // =========================================================================
  // ANALYTICS & CHARTS
  // =========================================================================
  function renderSessionBars() {
    if (!elements.sessionBarsWrapper) return;
    elements.sessionBarsWrapper.innerHTML = '';

    const items = [
      { name: '1st Semester (2022 Reg)', val: 51567, color: 'bar-emerald' },
      { name: '2nd Semester (2022 Reg)', val: 42932, color: 'bar-cyan' },
      { name: '4th Semester (2022 Reg)', val: 35334, color: 'bar-blue' },
      { name: '6th Semester (2022 Reg)', val: 35316, color: 'bar-emerald' },
      { name: '2025 Re-scrutiny Results', val: 33069, color: 'bar-amber' },
      { name: '2024 Re-scrutiny Results', val: 21928, color: 'bar-cyan' },
      { name: '3rd & 5th Semesters', val: 7321, color: 'bar-blue' },
      { name: '8th Semester (Graduates)', val: 2643, color: 'bar-emerald' }
    ];

    const max = 55000;
    items.forEach(item => {
      const pct = ((item.val / max) * 100).toFixed(1);
      const row = document.createElement('div');
      row.className = 'bar-row';
      row.innerHTML = `
        <div class="bar-label-row">
          <span>${item.name}</span>
          <span><strong>${item.val.toLocaleString()}</strong> (${pct}%)</span>
        </div>
        <div class="bar-track">
          <div class="bar-fill ${item.color}" style="width: ${pct}%;"></div>
        </div>
      `;
      elements.sessionBarsWrapper.appendChild(row);
    });
  }

  function renderDistrictBars(districts) {
    if (!districts || !elements.districtBarsWrapper) return;
    elements.districtBarsWrapper.innerHTML = '';

    const sorted = Object.entries(districts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);

    const max = sorted[0] ? sorted[0][1] : 5000;

    sorted.forEach(([dist, count]) => {
      const pct = ((count / max) * 100).toFixed(1);
      const row = document.createElement('div');
      row.className = 'bar-row';
      row.innerHTML = `
        <div class="bar-label-row">
          <span>${dist} District</span>
          <span><strong>${count.toLocaleString()}</strong> candidates</span>
        </div>
        <div class="bar-track">
          <div class="bar-fill bar-blue" style="width: ${pct}%;"></div>
        </div>
      `;
      elements.districtBarsWrapper.appendChild(row);
    });
  }

  function renderTopInstitutes() {
    if (!elements.topInstitutesGrid) return;
    if (!state.institutes || !elements.topInstTableBody) return;
    elements.topInstTableBody.innerHTML = '';

    const topList = [...state.institutes]
      .sort((a, b) => (b.total_rolls || 0) - (a.total_rolls || 0))
      .slice(0, 10);

    topList.forEach((inst, idx) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><strong>#${idx + 1}</strong></td>
        <td><strong>${inst.name}</strong></td>
        <td>${inst.code ? '<span class="inst-card-code">' + inst.code + '</span>' : '—'}</td>
        <td>${inst.district || '—'}</td>
        <td><strong style="color:#10b981;font-family:var(--font-mono);">${(inst.total_rolls || 0).toLocaleString()}</strong></td>
      `;
      tr.style.cursor = 'pointer';
      tr.addEventListener('click', () => openInstituteModal(inst.name, inst.code));
      elements.topInstTableBody.appendChild(tr);
    });
  }

  // Run on DOM load
  
    // =========================================================================
  // ACADEMIC HUB: CGPA CALCULATOR CONTROLLER (ALIGNED WITH INDEX.HTML)
  // =========================================================================
  let activeProbidhan = '2022';
  const probidhanWeights = {
    '2022': [5, 5, 5, 10, 15, 20, 25, 15],
    '2016': [5, 5, 5, 10, 15, 20, 25, 15]
  };

  function initCalculator() {
    setupCalcListeners();
    renderCalculatorGrid();
    calculateCgpaLive();
  }

  function setupCalcListeners() {
    const btn2022 = document.getElementById('btnReg2022');
    const btn2016 = document.getElementById('btnReg2016');
    const btnReset = document.getElementById('btnResetCalc');
    const btnPlan = document.getElementById('btnPlanTarget');

    if (btn2022) {
      btn2022.addEventListener('click', () => {
        activeProbidhan = '2022';
        btn2022.classList.add('active');
        if (btn2016) btn2016.classList.remove('active');
        renderCalculatorGrid();
        calculateCgpaLive();
      });
    }

    if (btn2016) {
      btn2016.addEventListener('click', () => {
        activeProbidhan = '2016';
        btn2016.classList.add('active');
        if (btn2022) btn2022.classList.remove('active');
        renderCalculatorGrid();
        calculateCgpaLive();
      });
    }

    if (btnReset) {
      btnReset.addEventListener('click', () => {
        document.querySelectorAll('.sem-gpa-calc-input').forEach(inp => {
          inp.value = '';
        });
        const targetInp = document.getElementById('targetCgpaInput');
        if (targetInp) targetInp.value = '';
        const targetRes = document.getElementById('targetPlannerResult') || document.getElementById('targetPlannerFeedback');
        if (targetRes) targetRes.innerHTML = 'Enter your target final CGPA to see what average GPA you must achieve in upcoming semesters.';
        calculateCgpaLive();
      });
    }

    if (btnPlan) {
      btnPlan.addEventListener('click', calculateTargetPlan);
    }
  }

  function renderCalculatorGrid() {
    const container = document.getElementById('semInputsGrid');
    if (!container) return;

    const weights = probidhanWeights[activeProbidhan] || probidhanWeights['2022'];
    let html = '';

    for (let sem = 1; sem <= 8; sem++) {
      const weight = weights[sem - 1];
      html += `
        <div class="sem-input-card">
          <div class="sem-card-top">
            <span class="sem-card-title">${sem}${getOrdinalSuffix(sem)} Semester</span>
            <span class="weight-badge">${weight}% Weight</span>
          </div>
          <div class="input-wrap">
            <input type="number" 
                   class="calc-gpa-input sem-gpa-calc-input" 
                   data-sem="${sem}" 
                   min="0" 
                   max="4.00" 
                   step="0.01" 
                   placeholder="e.g. 3.75"
                   oninput="handleGpaInputChange(this)">
          </div>
          <div class="sem-card-subtext">Max GPA: 4.00</div>
        </div>
      `;
    }

    container.innerHTML = html;

    // Attach input listeners
    container.querySelectorAll('.sem-gpa-calc-input').forEach(inp => {
      inp.addEventListener('input', calculateCgpaLive);
    });
  }

  window.handleGpaInputChange = function(input) {
    let val = parseFloat(input.value);
    if (val > 4.0) input.value = 4.00;
    if (val < 0) input.value = 0.00;
  };

  function calculateCgpaLive() {
    const weights = probidhanWeights[activeProbidhan] || probidhanWeights['2022'];
    const inputs = document.querySelectorAll('.sem-gpa-calc-input');
    const display = document.getElementById('calculatedCgpaDisplay');
    const label = document.getElementById('calculatedGradeLabel');
    if (!display) return;

    let totalWeightedScore = 0;
    let completedWeight = 0;
    let filledCount = 0;

    inputs.forEach(inp => {
      const sem = parseInt(inp.getAttribute('data-sem'), 10);
      const val = parseFloat(inp.value);
      if (!isNaN(val) && val >= 0 && val <= 4.0) {
        const weight = weights[sem - 1];
        totalWeightedScore += val * weight;
        completedWeight += weight;
        filledCount++;
      }
    });

    const bar = document.getElementById('calcProgressBar');
    if (bar) bar.style.width = `${completedWeight}%`;

    if (completedWeight === 0) {
      display.textContent = '0.00';
      if (label) label.textContent = 'Enter your semester GPAs to compute CGPA';
      return;
    }

    const calculatedCgpa = (totalWeightedScore / completedWeight).toFixed(2);
    display.textContent = calculatedCgpa;

    if (label) {
      const grade = getLetterGrade(parseFloat(calculatedCgpa));
      const statusText = completedWeight === 100 ? 'Final Graduation CGPA' : `Current Standing (${completedWeight}% Completed • ${filledCount}/8 Semesters)`;
      label.innerHTML = `<strong>${grade}</strong> — ${statusText}`;
    }
  }

  function getLetterGrade(cgpa) {
    if (cgpa >= 4.00) return 'A+ (Outstanding • 4.00)';
    if (cgpa >= 3.75) return 'A (Excellent • 3.75 - 3.99)';
    if (cgpa >= 3.50) return 'A- (Very Good • 3.50 - 3.74)';
    if (cgpa >= 3.25) return 'B+ (Good • 3.25 - 3.49)';
    if (cgpa >= 3.00) return 'B (Satisfactory • 3.00 - 3.24)';
    if (cgpa >= 2.75) return 'B- (Above Average • 2.75 - 2.99)';
    if (cgpa >= 2.50) return 'C+ (Average • 2.50 - 2.74)';
    if (cgpa >= 2.25) return 'C (Pass • 2.25 - 2.49)';
    if (cgpa >= 2.00) return 'D (Marginal Pass • 2.00 - 2.24)';
    return 'F (Fail • Below 2.00)';
  }

  function calculateTargetPlan() {
    const targetInp = document.getElementById('targetCgpaInput');
    const resultBox = document.getElementById('targetPlannerResult') || document.getElementById('targetPlannerFeedback');
    if (!targetInp || !resultBox) return;

    const targetCgpa = parseFloat(targetInp.value);
    if (isNaN(targetCgpa) || targetCgpa < 2.0 || targetCgpa > 4.0) {
      resultBox.innerHTML = `
        <div style="padding:0.75rem 1rem; background:rgba(239,68,68,0.15); border:1px solid rgba(239,68,68,0.3); border-radius:var(--radius-md); color:#fca5a5; font-size:0.85rem; font-weight:700;">
          Please enter a valid target CGPA between 2.00 and 4.00.
        </div>
      `;
      return;
    }

    const weights = probidhanWeights[activeProbidhan] || probidhanWeights['2022'];
    const inputs = document.querySelectorAll('.sem-gpa-calc-input');
    
    let currentWeightedScore = 0;
    let completedWeight = 0;
    let remainingWeight = 0;
    let remainingSems = [];

    inputs.forEach(inp => {
      const sem = parseInt(inp.getAttribute('data-sem'), 10);
      const val = parseFloat(inp.value);
      const weight = weights[sem - 1];
      if (!isNaN(val) && val >= 0) {
        currentWeightedScore += val * weight;
        completedWeight += weight;
      } else {
        remainingWeight += weight;
        remainingSems.push(sem);
      }
    });

    if (remainingWeight === 0) {
      resultBox.innerHTML = `
        <div style="padding:0.75rem 1rem; background:rgba(16,185,129,0.15); border:1px solid rgba(16,185,129,0.3); border-radius:var(--radius-md); color:#6ee7b7; font-size:0.85rem; font-weight:700;">
          All 8 semesters are filled! Your computed final CGPA is ${(currentWeightedScore / 100).toFixed(2)}.
        </div>
      `;
      return;
    }

    const requiredScore = (targetCgpa * 100) - currentWeightedScore;
    const requiredAvgGpa = requiredScore / remainingWeight;

    if (requiredAvgGpa > 4.00) {
      resultBox.innerHTML = `
        <div style="padding:0.75rem 1rem; background:rgba(239,68,68,0.15); border:1px solid rgba(239,68,68,0.3); border-radius:var(--radius-md); color:#fca5a5; font-size:0.85rem;">
          <strong>Target Unachievable Mathematically:</strong> Even with a perfect 4.00 GPA in all ${remainingSems.length} remaining semesters (${remainingWeight}% weight), the maximum achievable CGPA is <strong>${((currentWeightedScore + 4.0 * remainingWeight) / 100).toFixed(2)}</strong>.
        </div>
      `;
    } else if (requiredAvgGpa <= 2.00) {
      resultBox.innerHTML = `
        <div style="padding:0.75rem 1rem; background:rgba(16,185,129,0.15); border:1px solid rgba(16,185,129,0.3); border-radius:var(--radius-md); color:#6ee7b7; font-size:0.85rem;">
          <strong>Target Secured!</strong> You need at least a minimum passing GPA (2.00) in remaining semesters to achieve your target ${targetCgpa.toFixed(2)}.
        </div>
      `;
    } else {
      resultBox.innerHTML = `
        <div style="padding:0.85rem 1rem; background:rgba(16,185,129,0.15); border:1px solid rgba(16,185,129,0.35); border-radius:var(--radius-md); color:#ffffff; font-size:0.85rem;">
          <div style="font-weight:800; color:#10b981; font-size:0.95rem; margin-bottom:0.3rem;">Target Plan Calculated:</div>
          <div>You need an average GPA of <strong style="color:#10b981; font-size:1.1rem; font-family:var(--font-mono);">${requiredAvgGpa.toFixed(2)}</strong> across your remaining <strong>${remainingSems.length} semester(s)</strong> (${remainingWeight}% total weight).</div>
        </div>
      `;
    }
  }

  // =========================================================================
  // ACADEMIC HUB: EXAM ROUTINE CONTROLLER
  // =========================================================================
  let examRoutinesData = [];
  let activeExamDept = 'all';
  let activeExamSem = 'all';

  async function initExamRoutine() {
    startExamCountdown();
    setupExamRoutineListeners();
    await loadExamRoutines();
  }

  function startExamCountdown() {
    function update() {
      const now = new Date().getTime();
      
      // Calculate earliest upcoming exam date dynamically from examRoutinesData
      let targetTime = new Date('2026-08-20T10:00:00+06:00').getTime();
      if (Array.isArray(examRoutinesData) && examRoutinesData.length > 0) {
        let nearestFuture = Infinity;
        let earliestEver = Infinity;

        examRoutinesData.forEach(item => {
          const itemDt = parseExamDateTime(item).getTime();
          if (itemDt < earliestEver) earliestEver = itemDt;
          if (itemDt > now && itemDt < nearestFuture) {
            nearestFuture = itemDt;
          }
        });

        if (nearestFuture !== Infinity) {
          targetTime = nearestFuture;
        } else if (earliestEver !== Infinity) {
          targetTime = earliestEver;
        }
      }

      const diff = targetTime - now;

      if (diff <= 0) {
        const dEl = document.getElementById('cdDays');
        const hEl = document.getElementById('cdHours');
        const mEl = document.getElementById('cdMins');
        const sEl = document.getElementById('cdSecs');
        if (dEl) dEl.textContent = '00';
        if (hEl) hEl.textContent = '00';
        if (mEl) mEl.textContent = '00';
        if (sEl) sEl.textContent = '00';
        return;
      }

      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const secs = Math.floor((diff % (1000 * 60)) / 1000);

      const dEl = document.getElementById('cdDays');
      const hEl = document.getElementById('cdHours');
      const mEl = document.getElementById('cdMins');
      const sEl = document.getElementById('cdSecs');

      if (dEl) dEl.textContent = String(days).padStart(2, '0');
      if (hEl) hEl.textContent = String(hours).padStart(2, '0');
      if (mEl) mEl.textContent = String(mins).padStart(2, '0');
      if (sEl) sEl.textContent = String(secs).padStart(2, '0');
    }

    update();
    setInterval(update, 1000);
  }

  async function loadExamRoutines() {
    try {
      const res = await fetch('/api/exam-routines');
      if (res.ok) {
        const data = await res.json();
        examRoutinesData = data.schedules || [];
        renderExamSchedule();
      }
    } catch (e) {
      console.warn('Failed to load exam routines:', e);
    }
  }

  function setupExamRoutineListeners() {
    const pillsWrap = document.getElementById('examDeptPillsWrap');
    if (pillsWrap) {
      pillsWrap.querySelectorAll('.filter-pill-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          pillsWrap.querySelectorAll('.filter-pill-btn').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          activeExamDept = btn.getAttribute('data-dept');
          renderExamSchedule();
        });
      });
    }

    const semFilter = document.getElementById('examSemFilter');
    if (semFilter) {
      semFilter.addEventListener('change', () => {
        activeExamSem = semFilter.value;
        renderExamSchedule();
      });
    }

    const searchInput = document.getElementById('examRoutineSearchInput');
    if (searchInput) {
      searchInput.addEventListener('input', renderExamSchedule);
    }
  }

  function parseExamDateTime(item) {
    const rawDate = item.exam_date || '2026-08-20';
    let year = 2026, month = 7, day = 20;

    if (/^\d{4}-\d{2}-\d{2}/.test(rawDate)) {
      const parts = rawDate.split('-');
      year = parseInt(parts[0]);
      month = parseInt(parts[1]) - 1;
      day = parseInt(parts[2]);
    } else {
      const dMatch = rawDate.match(/(\d{1,2})\s+([A-Za-z]+),?\s*(\d{4})/);
      if (dMatch) {
        day = parseInt(dMatch[1]);
        const mStr = dMatch[2].toLowerCase();
        const months = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
        const mIdx = months.findIndex(m => mStr.startsWith(m.slice(0, 3)));
        if (mIdx !== -1) month = mIdx;
        year = parseInt(dMatch[3]);
      }
    }

    let hours = 10;
    let mins = 0;
    const timeStr = (item.shift || item.time_slot || '').toLowerCase();
    if (timeStr.includes('02:00') || timeStr.includes('2:00') || timeStr.includes('afternoon') || timeStr.includes('pm')) {
      hours = 14;
    } else if (timeStr.includes('10:00') || timeStr.includes('morning') || timeStr.includes('am')) {
      hours = 10;
    }

    return new Date(year, month, day, hours, mins, 0);
  }

  function renderExamSchedule() {
    const grid = document.getElementById('examScheduleGrid');
    if (!grid) return;

    const searchQ = (document.getElementById('examRoutineSearchInput') ? document.getElementById('examRoutineSearchInput').value : '').toLowerCase().trim();

    // 1. Filter items
    let filtered = examRoutinesData.filter(item => {
      if (activeExamDept !== 'all') {
        const dept = (item.department || '').toLowerCase();
        if (dept !== activeExamDept && dept !== 'common') return false;
      }
      if (activeExamSem !== 'all') {
        if ((item.semester || '').toLowerCase() !== activeExamSem.toLowerCase()) return false;
      }
      if (searchQ) {
        const code = (item.subject_code || '').toLowerCase();
        const name = (item.subject_name || '').toLowerCase();
        const dt = (item.exam_date || '').toLowerCase();
        if (!code.includes(searchQ) && !name.includes(searchQ) && !dt.includes(searchQ)) return false;
      }
      return true;
    });

    if (filtered.length === 0) {
      grid.innerHTML = `
        <div style="grid-column:1/-1; text-align:center; padding:3rem 1rem; color:var(--text-muted);">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:40px;height:40px;margin:0 auto 0.75rem;opacity:0.5;"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          <div style="font-size:1.1rem; font-weight:700; color:var(--text-primary);">No exam schedules found</div>
          <div style="font-size:0.85rem; margin-top:0.35rem;">Try changing technology, semester, or searching with 5-digit subject code.</div>
        </div>
      `;
      return;
    }

    // 2. Sort chronologically by date and time
    filtered.sort((a, b) => parseExamDateTime(a).getTime() - parseExamDateTime(b).getTime());

    // 3. Find NEXT upcoming exam based on current date/time
    const now = new Date();
    let nextExamItem = null;
    let minFutureDiff = Infinity;
    let nearestOverall = filtered[0];
    let minOverallDiff = Infinity;

    filtered.forEach(item => {
      const dt = parseExamDateTime(item);
      const diff = dt.getTime() - now.getTime();
      if (diff >= 0 && diff < minFutureDiff) {
        minFutureDiff = diff;
        nextExamItem = item;
      }
      if (Math.abs(diff) < minOverallDiff) {
        minOverallDiff = Math.abs(diff);
        nearestOverall = item;
      }
    });

    const targetNext = nextExamItem || nearestOverall;
    const targetDt = parseExamDateTime(targetNext);
    const targetDateStr = targetNext.exam_date;
    const targetIsMorning = (targetNext.shift || '').includes('10:00') || (targetNext.shift || '').toLowerCase().includes('morning');

    grid.innerHTML = filtered.map(item => {
      const isMorning = (item.shift || '').includes('10:00') || (item.shift || '').toLowerCase().includes('morning');
      const shiftClass = isMorning ? 'morning' : 'afternoon';
      const shiftLabel = isMorning ? '🌅 Morning Shift (10:00 AM)' : '🌇 Afternoon Shift (02:00 PM)';
      
      const itemDt = parseExamDateTime(item);
      const isNextExam = (targetNext && item.subject_code === targetNext.subject_code && item.exam_date === targetNext.exam_date && isMorning === targetIsMorning);

      // Remaining countdown label
      const diffMs = itemDt.getTime() - now.getTime();
      let countdownText = '';
      if (diffMs > 0) {
        const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        if (days === 0) {
          countdownText = `🔥 Starts in ${hours} hours`;
        } else if (days === 1) {
          countdownText = `⏳ Tomorrow (${hours}h remaining)`;
        } else {
          countdownText = `⏳ In ${days} days, ${hours} hrs`;
        }
      } else {
        countdownText = `✓ Exam Finished`;
      }

      return `
        <div class="exam-schedule-card ${isNextExam ? 'next-exam-highlight' : ''}">
          ${isNextExam ? `
            <div class="next-exam-top-strip">
              <span class="next-exam-pill"><span class="pulse-dot"></span> NEXT UPCOMING EXAM</span>
              <span class="next-exam-countdown-chip">${countdownText}</span>
            </div>
          ` : ''}

          <div class="exam-card-header">
            <span class="exam-date-badge ${isNextExam ? 'highlight' : ''}">📅 ${item.exam_date} (${item.day_name || 'Day'})</span>
            <span class="shift-tag ${shiftClass}">${item.semester ? item.semester + ' Sem' : 'Exam'}</span>
          </div>

          <div>
            <div class="exam-subject-code-chip">Code: ${item.subject_code}</div>
            <div class="exam-subject-name" style="${isNextExam ? 'color:#10b981; font-size:1.1rem;' : ''}">${item.subject_name}</div>
          </div>

          <div class="exam-card-footer">
            <span style="${isNextExam ? 'color:var(--text-primary); font-weight:700;' : ''}">${shiftLabel}</span>
            <span style="font-weight:800; color:#10b981;">${item.department || 'All'}</span>
          </div>
        </div>
      `;
    }).join('');
  }

    let classRoutineData = null;
  let activeClassGroup = 'CST 7/2';
  let activeClassDay = 'Sunday';

  async function initClassRoutine() {
    setupClassRoutineListeners();
    await loadClassRoutine();
  }

  async function loadClassRoutine() {
    try {
      const res = await fetch(`/api/class-routines?group=${encodeURIComponent(activeClassGroup)}`);
      if (res.ok) {
        classRoutineData = await res.json();
        renderClassRoutine();
      }
    } catch (e) {
      console.warn('Failed to load class routine:', e);
    }
  }

    function setupClassRoutineListeners() {
    const groupSelect = document.getElementById('classGroupSelect');
    if (groupSelect) {
      groupSelect.addEventListener('change', () => {
        activeClassGroup = groupSelect.value;
        loadClassRoutine();
      });
    }

    const groupPillsWrap = document.getElementById('classGroupPillsWrap');
    if (groupPillsWrap) {
      groupPillsWrap.querySelectorAll('.filter-pill-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          groupPillsWrap.querySelectorAll('.filter-pill-btn').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          activeClassGroup = btn.getAttribute('data-group');
          if (groupSelect) groupSelect.value = activeClassGroup;
          loadClassRoutine();
        });
      });
    }

    const dayPillsWrap = document.getElementById('classDayPillsWrap');
    if (dayPillsWrap) {
      dayPillsWrap.querySelectorAll('.filter-pill-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          dayPillsWrap.querySelectorAll('.filter-pill-btn').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          activeClassDay = btn.getAttribute('data-day');
          renderClassRoutine();
        });
      });
    }

    const btnPrint = document.getElementById('btnPrintClassRoutine');
    if (btnPrint) {
      btnPrint.addEventListener('click', () => window.print());
    }
  }

  function renderClassRoutine() {
    const grid = document.getElementById('classRoutineGrid');
    if (!grid || !classRoutineData) return;

    const daysObj = classRoutineData.days || {};
    let periodsToRender = [];

    if (activeClassDay === 'all') {
      for (const [day, list] of Object.entries(daysObj)) {
        list.forEach(p => {
          periodsToRender.push({ ...p, day_name: day });
        });
      }
    } else {
      periodsToRender = (daysObj[activeClassDay] || []).map(p => ({ ...p, day_name: activeClassDay }));
    }

    if (periodsToRender.length === 0) {
      grid.innerHTML = `
        <div style="grid-column:1/-1; text-align:center; padding:3rem 1rem; color:var(--text-muted);">
          <div style="font-size:1.1rem; font-weight:700; color:var(--text-primary);">No classes scheduled for ${activeClassDay}</div>
          <div style="font-size:0.85rem; margin-top:0.35rem;">Enjoy your academic preparation day!</div>
        </div>
      `;
      return;
    }

    grid.innerHTML = periodsToRender.map(p => `
      <div class="period-card-item">
        <div class="period-top-meta">
          <span class="period-num-badge">Period ${p.period_no || '1'}</span>
          <span>${p.day_name} • ${p.time_slot || ''}</span>
        </div>
        <div class="period-subject-title">${p.subject_name}</div>
        <div style="font-size:0.8rem; font-family:var(--font-mono); color:#38bdf8;">Code: ${p.subject_code || '—'}</div>
        <div class="period-bottom-details">
          <span class="teacher-code-pill">👤 Teacher: ${p.teacher_name || 'Dept'}</span>
          <span class="room-badge-pill">🚪 ${p.room_no || 'Classroom'}</span>
        </div>
      </div>
    `).join('');
  }

    // =========================================================================
  // ACADEMIC HUB: BOOKS & SYLLABUS CONTROLLER
  // =========================================================================
  let booksCatalogData = [];
  let activeBooksDept = 'all';
  let activeBooksSem = 'all';

  async function initBooksCatalog() {
    setupBooksListeners();
    await loadBooksCatalog();
  }

  async function loadBooksCatalog() {
    try {
      const res = await fetch('/api/syllabus-books');
      if (res.ok) {
        const data = await res.json();
        booksCatalogData = data.books || [];
        renderBooksCatalog();
      }
    } catch (e) {
      console.warn('Failed to load books catalog:', e);
    }
  }

  function setupBooksListeners() {
    const deptSelect = document.getElementById('booksDeptFilter');
    if (deptSelect) {
      deptSelect.addEventListener('change', () => {
        activeBooksDept = deptSelect.value;
        renderBooksCatalog();
      });
    }

    const semSelect = document.getElementById('booksSemFilter');
    if (semSelect) {
      semSelect.addEventListener('change', () => {
        activeBooksSem = semSelect.value;
        renderBooksCatalog();
      });
    }

    const searchInput = document.getElementById('booksSearchInput');
    if (searchInput) {
      searchInput.addEventListener('input', renderBooksCatalog);
    }
  }

  function renderBooksCatalog() {
    const grid = document.getElementById('booksCatalogGrid');
    if (!grid) return;

    const searchInput = document.getElementById('booksSearchInput');
    const searchQ = (searchInput ? searchInput.value : '').toLowerCase().trim();

    // Read directly from select elements if available to ensure 100% sync
    const deptSelect = document.getElementById('booksDeptFilter');
    const semSelect = document.getElementById('booksSemFilter');
    if (deptSelect) activeBooksDept = deptSelect.value;
    if (semSelect) activeBooksSem = semSelect.value;

    const filtered = booksCatalogData.filter(item => {
      // 1. Department filter (supports fuzzy matches like Computer, CST, Electrical, ET, Common)
      if (activeBooksDept && activeBooksDept !== 'all') {
        const itemDept = (item.department || '').toLowerCase().trim();
        const targetDept = activeBooksDept.toLowerCase().trim();

        const isMatch = itemDept === targetDept || 
                        itemDept.includes(targetDept) || 
                        targetDept.includes(itemDept) || 
                        itemDept === 'common';
        if (!isMatch) return false;
      }

      // 2. Semester filter (e.g. 1st, 2nd, 3rd ... 8th)
      if (activeBooksSem && activeBooksSem !== 'all') {
        const itemSem = (item.semester || '').toLowerCase().trim();
        const targetSem = activeBooksSem.toLowerCase().trim();
        if (itemSem !== targetSem) return false;
      }

      // 3. Search query filter (subject code or book name)
      if (searchQ) {
        const code = (item.subject_code || '').toLowerCase();
        const name = (item.subject_name || '').toLowerCase();
        const dept = (item.department || '').toLowerCase();
        if (!code.includes(searchQ) && !name.includes(searchQ) && !dept.includes(searchQ)) {
          return false;
        }
      }

      return true;
    });

    if (filtered.length === 0) {
      grid.innerHTML = `
        <div style="grid-column:1/-1; text-align:center; padding:3.5rem 1rem; color:var(--text-muted); background:var(--bg-card); border-radius:var(--radius-xl); border:1px solid var(--border-card);">
          <div style="font-size:1.8rem; margin-bottom:0.5rem;">📚</div>
          <div style="font-size:1.15rem; font-weight:800; color:var(--text-primary);">No Textbooks Found</div>
          <div style="font-size:0.85rem; margin-top:0.35rem; color:var(--text-secondary);">
            No matching curriculum books for <strong>${activeBooksDept === 'all' ? 'All Depts' : activeBooksDept}</strong>, <strong>${activeBooksSem === 'all' ? 'All Semesters' : activeBooksSem + ' Semester'}</strong>.
          </div>
          <button class="btn btn-emerald" style="margin-top:1.25rem; font-size:0.85rem; padding:0.5rem 1.25rem; display:inline-flex;" onclick="resetBooksFilters()">
            Reset All Book Filters
          </button>
        </div>
      `;
      return;
    }

    grid.innerHTML = filtered.map(item => `
      <div class="book-card-item">
        <div>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.4rem;">
            <span class="book-code-badge">Code: ${item.subject_code}</span>
            <span style="font-size:0.75rem; font-weight:700; color:#10b981; background:rgba(16,185,129,0.12); padding:0.2rem 0.6rem; border-radius:999px;">
              ${item.department || 'Technology'}
            </span>
          </div>
          <div class="book-title">${item.subject_name}</div>
          <div style="font-size:0.8rem; color:var(--text-secondary); margin-top:0.35rem;">
            ${item.semester ? item.semester + ' Semester' : 'All Semesters'} • Probidhan ${item.probidhan || '2022'}
          </div>
        </div>

        <div class="book-credits-row">
          <div class="credit-metric">
            <span class="credit-lbl">T-P-C</span>
            <span class="credit-val">${item.t || 0}-${item.p || 0}-${item.c || 0}</span>
          </div>
          <div class="credit-metric">
            <span class="credit-lbl">Theory Marks</span>
            <span class="credit-val">${(item.tc || 0) + (item.tf || 0)}</span>
          </div>
          <div class="credit-metric">
            <span class="credit-lbl">Practical</span>
            <span class="credit-val">${(item.pc || 0) + (item.pf || 0)}</span>
          </div>
          <div class="credit-metric">
            <span class="credit-lbl">Total Marks</span>
            <span class="credit-val" style="color:#10b981;">${item.total_marks || 0}</span>
          </div>
        </div>
      </div>
    `).join('');
  }

  window.resetBooksFilters = function() {
    const deptSelect = document.getElementById('booksDeptFilter');
    const semSelect = document.getElementById('booksSemFilter');
    const searchInput = document.getElementById('booksSearchInput');
    if (deptSelect) deptSelect.value = 'all';
    if (semSelect) semSelect.value = 'all';
    if (searchInput) searchInput.value = '';
    activeBooksDept = 'all';
    activeBooksSem = 'all';
    renderBooksCatalog();
  };

  // =========================================================================
  // ACADEMIC HUB: NOTICE BOARD CONTROLLER
  // =========================================================================
  let noticesData = [];
  let activeNoticeCategory = 'all';

  async function initNoticeBoard() {
    setupNoticeListeners();
    await loadNotices();
  }

  async function loadNotices() {
    try {
      const res = await fetch('/api/notices');
      if (res.ok) {
        const data = await res.json();
        noticesData = data.notices || [];
        renderNotices();
      }
    } catch (e) {
      console.warn('Failed to load notices:', e);
    }
  }

  function setupNoticeListeners() {
    const pillsWrap = document.getElementById('noticeCategoryPillsWrap');
    if (pillsWrap) {
      pillsWrap.querySelectorAll('.filter-pill-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          pillsWrap.querySelectorAll('.filter-pill-btn').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          activeNoticeCategory = btn.getAttribute('data-cat');
          renderNotices();
        });
      });
    }

    const searchInput = document.getElementById('noticeSearchInput');
    if (searchInput) {
      searchInput.addEventListener('input', renderNotices);
    }

    // Modal
    const modal = document.getElementById('noticeDetailModal');
    const btnClose = document.getElementById('btnCloseNoticeModal');
    const btnDismiss = document.getElementById('btnDismissNoticeModal');

    if (btnClose) btnClose.addEventListener('click', () => modal.classList.remove('active'));
    if (btnDismiss) btnDismiss.addEventListener('click', () => modal.classList.remove('active'));
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.classList.remove('active');
      });
    }
  }

  function renderNotices() {
    const grid = document.getElementById('noticesGrid');
    if (!grid) return;

    const searchQ = (document.getElementById('noticeSearchInput') ? document.getElementById('noticeSearchInput').value : '').toLowerCase().trim();

    const filtered = noticesData.filter(n => {
      if (activeNoticeCategory !== 'all') {
        if ((n.category || '').toLowerCase() !== activeNoticeCategory.toLowerCase()) return false;
      }
      if (searchQ) {
        const title = (n.title || '').toLowerCase();
        const desc = (n.description || '').toLowerCase();
        if (!title.includes(searchQ) && !desc.includes(searchQ)) return false;
      }
      return true;
    });

    if (filtered.length === 0) {
      grid.innerHTML = `
        <div style="grid-column:1/-1; text-align:center; padding:3rem 1rem; color:var(--text-muted);">
          <div style="font-size:1.1rem; font-weight:700; color:var(--text-primary);">No notices matching filter</div>
        </div>
      `;
      return;
    }

    grid.innerHTML = filtered.map((n, idx) => {
      const cat = (n.category || 'Academic').toLowerCase();
      const isPinned = n.is_pinned;
      const pubDate = n.published_date ? new Date(n.published_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Official Notice';

      return `
        <div class="notice-card-v2 ${isPinned ? 'pinned' : ''}">
          ${isPinned ? '<div class="notice-pin-indicator">📌 Pinned</div>' : ''}
          <div>
            <span class="notice-cat-badge ${cat}">${n.category || 'Notice'}</span>
            <div class="notice-card-title" style="margin-top:0.6rem;">${n.title}</div>
            <div class="notice-card-desc" style="margin-top:0.5rem;">${n.description}</div>
          </div>

          <div class="notice-card-footer">
            <span>📅 ${pubDate}</span>
            <button class="read-notice-btn" onclick="window.viewNoticeDetail(${idx})">
              <span>Read Full Notice</span>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:14px;height:14px;"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
            </button>
          </div>
        </div>
      `;
    }).join('');
  }

  window.viewNoticeDetail = function(idx) {
    const n = noticesData[idx];
    if (!n) return;

    const modal = document.getElementById('noticeDetailModal');
    const catEl = document.getElementById('noticeModalCategory');
    const titleEl = document.getElementById('noticeModalTitle');
    const dateEl = document.getElementById('noticeModalDate');
    const bodyEl = document.getElementById('noticeModalBody');

    if (catEl) {
      catEl.textContent = n.category || 'Official Announcement';
      catEl.className = `notice-cat-badge ${(n.category || 'academic').toLowerCase()}`;
    }
    if (titleEl) titleEl.textContent = n.title;
    if (dateEl) dateEl.textContent = `Published Date: ${n.published_date ? new Date(n.published_date).toLocaleDateString() : 'Official Board Notice'}`;
    if (bodyEl) bodyEl.textContent = n.description;

    if (modal) modal.classList.add('active');
  };

  // =========================================================================
  // EXTENDED MAIN TAB ROUTER
  // =========================================================================
    function switchMainTab(targetTab) {
    document.querySelectorAll('.nav-tab').forEach(t => {
      if (t.classList.contains('admin-nav-link')) return;
      const isMatch = t.getAttribute('data-tab') === targetTab || 
                      (targetTab === 'search' && t.getAttribute('data-tab') === 'single-search') ||
                      (targetTab === 'single-search' && t.getAttribute('data-tab') === 'search');
      t.classList.toggle('active', isMatch);
    });

    const panelMap = {
      'search': 'panelSingleSearch',
      'single-search': 'panelSingleSearch',
      'calculator': 'panelCalculator',
      'exam-routine': 'panelExamRoutine',
      'class-routine': 'panelClassRoutine',
      'books': 'panelBooks',
      'notices': 'panelNotices'
    };

    const activePanelId = panelMap[targetTab] || 'panelSingleSearch';

    document.querySelectorAll('.tab-panel').forEach(p => {
      const isTarget = (p.id === activePanelId);
      p.classList.toggle('active', isTarget);
      p.style.display = isTarget ? 'block' : 'none';
    });

    // Lazy load triggers
    if (targetTab === 'calculator') initCalculator();
    else if (targetTab === 'exam-routine') initExamRoutine();
    else if (targetTab === 'class-routine') initClassRoutine();
    else if (targetTab === 'books') initBooksCatalog();
    else if (targetTab === 'notices') initNotices();
  }

  // Extended nav tabs listener
  document.querySelectorAll('.nav-tab').forEach(tab => {
    tab.addEventListener('click', (e) => {
      if (tab.classList.contains('admin-nav-link')) return; // normal anchor tag
      e.preventDefault();
      const target = tab.getAttribute('data-tab');
      if (target) switchMainTab(target);
    });
  });

  // Run on DOM load
  document.addEventListener('DOMContentLoaded', () => {
    init();
    initCalculator();
    initExamRoutine();
    initClassRoutine();
    initBooksCatalog();
    initNoticeBoard();
  });

})();
