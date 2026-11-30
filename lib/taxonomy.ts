// Seed taxonomy for PICK ME. This is DATA only: it is inserted into the database by lib/seed.ts
// and from then on the DB (editable via the admin Skill Database) is the source of truth.
// Skill format: "Name|alias/alias".  Add a line here, or use the admin UI, to extend — no app code changes.

export const SKILL_CATEGORIES: { name: string; icon: string; skills: string }[] = [
  { name: "Technology & Software", icon: "Code2", skills: "Software development|Programmer/Software Engineer;Frontend development|Front-end development/Front End;Backend development|Back-end development;Full-stack development|Fullstack/Full Stack Developer;Web development;Mobile app development|App development;Android development;iOS development;React|ReactJS/React.js;Next.js|NextJS;Angular|AngularJS;Vue.js|Vue/VueJS;JavaScript|JS;TypeScript|TS;Python;Java;C++;C#;PHP;Node.js|NodeJS/Node;Django;Flask;SQL;PostgreSQL|Postgres;MySQL;MongoDB|Mongo;API development|REST API;Cloud computing;AWS|Amazon Web Services;Azure|Microsoft Azure;Google Cloud|GCP;DevOps;Docker;Kubernetes|K8s;Cybersecurity|Information Security;Network administration;IT support|Helpdesk;System administration|Sysadmin;Software testing|QA/Manual testing;QA automation|Test automation;AI development;Machine learning|ML;Deep learning;Data engineering;Data science;Data analytics|Data analysis;Business intelligence|BI;Power BI;Tableau;Excel|MS Excel/Microsoft Excel;Blockchain;Game development;UI engineering;Technical support" },
  { name: "Design & Creative", icon: "Palette", skills: "Graphic design|Graphic Artist/Graphic Designer;UI design|User interface design;UX design|User experience design;Product design;Logo design;Brand identity|Branding;Packaging design;Social media design|Instagram creative design/Social media creatives;Presentation design;Canva;Adobe Photoshop|Photoshop;Adobe Illustrator|Illustrator;Adobe InDesign|InDesign;Figma;Web design;Motion graphics;Animation;3D modelling|3D modeling;3D rendering;Illustration;Character design;Video editing|Video editor;Photography|Photographer;Videography|Videographer;Photo editing|Retouching;Art direction;Interior design;Fashion design;Textile design;Industrial design;Creative direction" },
  { name: "Marketing & Sales", icon: "Megaphone", skills: "Digital marketing|Online marketing;Social media marketing|Social Media Manager/SMM;SEO|Search engine optimization;SEM|Search engine marketing;Google Ads|AdWords;Meta Ads|Facebook Ads;Performance marketing;Content marketing;Email marketing;Influencer marketing;Affiliate marketing;Brand strategy;Marketing research;Market research;Lead generation;Sales development|SDR;Business development|BD;B2B sales;B2C sales;Account management;Customer acquisition;CRM management;HubSpot;Salesforce;Shopify marketing;E-commerce marketing|Ecommerce marketing;Public relations|PR;Community management;Copywriting|Copywriter;Advertising;Campaign management" },
  { name: "Writing & Communication", icon: "PenLine", skills: "Content writing|Content writer;Blog writing|Blogging;Technical writing;Creative writing;Scriptwriting|Script writing;Ghostwriting;Editing|Copy editing;Proofreading;Journalism;Research writing;Academic writing;Grant writing;Resume writing|CV writing;Translation;Transcription;Subtitling;Speech writing;Documentation;Business communication" },
  { name: "Business & Management", icon: "Briefcase", skills: "Business administration;Business strategy;Business analysis|Business analyst;Project management|Project manager;Product management;Operations management;Human resources|HR;Recruitment|Recruiter;Talent acquisition;Payroll management|Payroll;Financial planning;Financial analysis;Accounting|Accountant;Bookkeeping;Auditing;Tax preparation;Entrepreneurship;Consulting|Consultant;Supply chain management;Procurement|Purchasing;Inventory management;Logistics;Customer relationship management;Data entry;Administrative assistance|Admin assistant;Virtual assistance|Virtual assistant/VA;Executive assistance;Office management" },
  { name: "Finance & Legal", icon: "Scale", skills: "Financial modelling;Investment analysis;Banking;Risk management;Compliance;Financial reporting;GST accounting|GST filing;Tally|Tally ERP/Tally Prime;Taxation;Corporate finance;Insurance;Audit assistance;Legal research;Contract review;Legal drafting;Paralegal services|Paralegal;Corporate law;Intellectual property|IP law;Company secretarial support|Company secretary" },
  { name: "Healthcare & Medical", icon: "HeartPulse", skills: "General nursing|Staff nurse;Registered nursing|RN;Patient care|Patient attendant;Elderly care|Senior care;Home healthcare|Home nursing;Physiotherapy;Occupational therapy;Medical assistance;Pharmacy|Pharmacist;Laboratory technology|Lab technician;Medical laboratory testing;Radiology;Medical imaging;Clinical research;Medical coding;Medical billing;Healthcare administration;Dental assistance;Nutrition counselling;Dietetics|Dietician;Mental health counselling|Counselling;First aid;Emergency medical assistance|EMT;Care coordination;General medicine|Physician;Surgery;Paediatrics|Pediatrics;Gynaecology;Dentistry;Ayurveda;Veterinary care" },
  { name: "Education & Training", icon: "GraduationCap", skills: "School teaching|Teacher;Primary teaching;Secondary teaching;Higher education teaching|Lecturer;Mathematics tutoring|Maths tutor;Science tutoring;English tutoring;Language teaching;Coding instruction;Music teaching;Art teaching;Special education;Early childhood education;Preschool teaching;Academic counselling;Career counselling;Online tutoring;Corporate training|Trainer;Skill development;Educational content creation;Curriculum development;Test preparation|Exam coaching" },
  { name: "Construction & Engineering", icon: "HardHat", skills: "Civil engineering;Mechanical engineering;Electrical engineering;Electronics engineering;Structural engineering;Architecture;AutoCAD;Revit;BIM;Quantity surveying;Site supervision|Site supervisor;Construction management;Plumbing;Electrical installation|Wiring;Welding;Carpentry;Masonry|Mason/Mistri;Painting;Tiling;Roofing;HVAC installation;HVAC maintenance;Steel fabrication;Surveying;Equipment operation;Heavy machinery operation|JCB operator;Maintenance engineering;Quality inspection" },
  { name: "Skilled Trades", icon: "Wrench", skills: "Electrician|Electrical technician;Plumber;Carpenter|Woodworker;Welder;Painter;Mechanic;Automobile technician|Auto mechanic;AC technician|AC Repair/Air Conditioning Repair;Refrigerator technician|Fridge repair;Appliance repair;Mobile repair|Phone repair;Computer repair|Laptop repair;CCTV installation;Solar panel installation|Solar installer;Machine operation|CNC operator;Industrial maintenance;Generator maintenance;Locksmith;Fabrication|Fabricator;Pest-control services|Pest control;Gardening|Gardener;Landscaping" },
  { name: "Hospitality & Food", icon: "ChefHat", skills: "Cooking|Cook;Professional chef|Chef;Baking|Baker;Pastry making;Catering;Food preparation;Kitchen assistance|Kitchen helper;Restaurant management;Restaurant service|Waiter/Steward;Bartending|Bartender;Barista;Hotel management;Housekeeping|Room attendant;Front desk operations;Event catering;Food delivery;Food safety|FSSAI;Menu planning" },
  { name: "Domestic & Personal Services", icon: "Home", skills: "Babysitting;Childcare;Nanny services|Nanny/Aaya;Elderly companionship;Home assistance|Domestic help;Domestic cleaning|House cleaning;Cooking assistance;Laundry;Ironing|Dhobi;Personal assistance;Driver services;Chauffeur services;Pet sitting;Dog walking;Pet grooming;Home organisation;Security guarding;Caregiving|Caregiver" },
  { name: "Transport & Logistics", icon: "Truck", skills: "Driving|Driver;Commercial driving;Delivery driving|Delivery partner;Two-wheeler delivery|Bike delivery;Truck driving;Fleet management;Warehouse operations;Packaging;Loading and unloading;Dispatch management;Inventory handling;Forklift operation;Route planning;Logistics coordination;Supply chain operations" },
  { name: "Beauty & Wellness", icon: "Sparkles", skills: "Hair styling|Hairdresser;Hair cutting|Barber;Hair colouring;Makeup artistry|Makeup artist/MUA;Bridal makeup;Skin care;Beautician services|Beautician;Nail artistry;Spa therapy;Massage therapy|Masseur;Personal training|Personal trainer;Fitness coaching;Yoga instruction|Yoga teacher;Pilates instruction;Wellness coaching;Salon management" },
  { name: "Events & Entertainment", icon: "PartyPopper", skills: "Event planning;Event management;Wedding planning;Event coordination;Stage management;Sound engineering;Lighting operation;DJ services|DJ;Live performance;Acting|Actor;Dance|Dancer;Choreography;Music production;Instrument teaching;Emceeing|Anchoring;Hosting;Event decoration;Set design" },
  { name: "Agriculture & Environment", icon: "Sprout", skills: "Farming|Farmer;Agricultural labour|Farm labour;Crop management;Horticulture;Irrigation;Animal husbandry;Dairy farming;Poultry farming;Farm equipment operation|Tractor driving;Agricultural machinery maintenance;Soil testing;Environmental consulting;Waste management;Recycling operations;Sustainability consulting" },
  { name: "Security & Facility Management", icon: "ShieldCheck", skills: "Security guard;Facility management;Building maintenance;Fire safety;Firefighting;CCTV monitoring;Access control;Safety inspection;Occupational safety|EHS;Housekeeping supervision;Property maintenance" },
  { name: "Customer Service & Support", icon: "Headset", skills: "Customer support|Customer service;Call centre operations|BPO;Telecalling|Telecaller;Customer success;Complaint resolution;Chat support;Email support;Front desk assistance;Reception|Receptionist;Client servicing" },
  { name: "Retail & Sales Floor", icon: "Store", skills: "Retail sales|Shop assistant/Salesman;Cash handling|Cashier;Billing|POS billing;Visual merchandising;Store management;Stock replenishment;Door-to-door sales;Counter sales" },
  { name: "Tailoring & Fashion", icon: "Scissors", skills: "Tailoring|Tailor/Darzi;Stitching;Embroidery;Alterations;Pattern making;Garment finishing;Boutique management" },
  { name: "Languages & Local Services", icon: "Languages", skills: "English;Hindi;Telugu;Tamil;Kannada;Malayalam;Marathi;Bengali;Gujarati;Punjabi;Urdu;Sanskrit;Foreign language translation;Interpretation;Local guide services|Tour guide;Sign language interpretation" },
  { name: "Emerging & Other", icon: "Rocket", skills: "Prompt engineering;AI workflow automation;No-code development|No code;Low-code development;n8n;Zapier;Make.com|Integromat;Robotics;IoT;Drone operation|Drone pilot;3D printing;Research assistance|Researcher;User testing;Mystery shopping;Product testing;Data labelling;Survey operations|Surveyor;General labour|Helper/Labour;Warehouse labour;Event staffing;Temporary staffing" },
];

// Explicit relatedness (beyond "same category"): [a, b, strength 0..1]
export const RELATED_SKILLS: [string, string, number][] = [
  ["Canva", "Graphic design", 0.85], ["Adobe Photoshop", "Graphic design", 0.85], ["Adobe Illustrator", "Graphic design", 0.85],
  ["Social media design", "Graphic design", 0.8], ["Logo design", "Graphic design", 0.8], ["Brand identity", "Logo design", 0.7],
  ["Canva", "Social media design", 0.8], ["Canva", "Adobe Photoshop", 0.6], ["Figma", "UI design", 0.85], ["UI design", "UX design", 0.7], ["Web design", "UI design", 0.7],
  ["React", "JavaScript", 0.8], ["Next.js", "React", 0.85], ["TypeScript", "JavaScript", 0.85], ["Node.js", "JavaScript", 0.75], ["Frontend development", "React", 0.8],
  ["Full-stack development", "Frontend development", 0.7], ["Full-stack development", "Backend development", 0.7], ["Software development", "Full-stack development", 0.8],
  ["Web development", "Frontend development", 0.8], ["Python", "Data analytics", 0.5], ["SQL", "Data analytics", 0.7], ["Power BI", "Data analytics", 0.75], ["Excel", "Data analytics", 0.6],
  ["Digital marketing", "Social media marketing", 0.8], ["Digital marketing", "SEO", 0.75], ["Performance marketing", "Google Ads", 0.8], ["Performance marketing", "Meta Ads", 0.8], ["Content marketing", "Content writing", 0.7],
  ["Content writing", "Blog writing", 0.85], ["Copywriting", "Content writing", 0.7], ["Photography", "Photo editing", 0.6], ["Videography", "Video editing", 0.6],
  ["Accounting", "Bookkeeping", 0.8], ["Accounting", "Tally", 0.8], ["GST accounting", "Taxation", 0.75], ["Tally", "GST accounting", 0.7],
  ["Registered nursing", "General nursing", 0.9], ["Patient care", "Elderly care", 0.7], ["Elderly care", "Caregiving", 0.85], ["Home healthcare", "Elderly care", 0.7],
  ["Childcare", "Nanny services", 0.9], ["Childcare", "Babysitting", 0.9], ["Primary teaching", "School teaching", 0.9], ["Mathematics tutoring", "Primary teaching", 0.5], ["Early childhood education", "Preschool teaching", 0.9],
  ["Electrician", "Electrical installation", 0.9], ["Electrical installation", "Solar panel installation", 0.5], ["Welding", "Welder", 0.95], ["Welding", "Steel fabrication", 0.7], ["Fabrication", "Steel fabrication", 0.85],
  ["Professional chef", "Cooking", 0.8], ["Cooking", "Baking", 0.6], ["Baking", "Pastry making", 0.8], ["Catering", "Event catering", 0.9], ["Cooking", "Cooking assistance", 0.8],
  ["Driving", "Delivery driving", 0.7], ["Delivery driving", "Two-wheeler delivery", 0.7], ["Customer support", "Chat support", 0.8], ["Customer support", "Email support", 0.8], ["Customer support", "Call centre operations", 0.7],
  ["Front desk operations", "Reception", 0.85], ["Hotel management", "Front desk operations", 0.6], ["Makeup artistry", "Bridal makeup", 0.9], ["Beautician services", "Makeup artistry", 0.6], ["Hair styling", "Hair cutting", 0.7],
  ["Civil engineering", "Site supervision", 0.7], ["Civil engineering", "AutoCAD", 0.5], ["Quantity surveying", "Civil engineering", 0.6], ["Housekeeping", "Domestic cleaning", 0.8], ["Event planning", "Event management", 0.9],
];

export const INDUSTRIES = ["Information Technology", "Design & Media", "Marketing & Advertising", "Education", "Healthcare", "Construction & Real Estate", "Manufacturing", "Hospitality & Food", "Retail & E-commerce", "Finance & Accounting", "Legal Services", "Logistics & Transport", "Agriculture", "Domestic Services", "Beauty & Wellness", "Events & Entertainment", "Security & Facilities", "Telecom & BPO", "Non-profit", "Individual / Household", "Other"];

// Occupation format: "Name|Category|Subcategory|alt names (;)|skills (;)|qualification|certification/licence|flags|employment types"
// flags: D = degree usually required, R = regulated (licence verification), blank = practical experience sufficient
// employment types default: full_time;part_time;contract;freelance
export const OCCUPATIONS = `
Software Engineer|Technology & Software|Software|Developer;Programmer;SDE|Software development;JavaScript;Python;SQL;API development|B.Tech/BCA or equivalent skills||D|full_time;contract;freelance
Frontend Developer|Technology & Software|Web|UI Developer;Web Developer|Frontend development;React;JavaScript;TypeScript;Web design|Degree preferred, portfolio accepted|||full_time;contract;freelance
Backend Developer|Technology & Software|Web|API Developer|Backend development;Node.js;Python;SQL;API development|||D|full_time;contract;freelance
Full-stack Developer|Technology & Software|Web|Fullstack Engineer|Full-stack development;React;Node.js;TypeScript;PostgreSQL|||D|full_time;contract;freelance
Mobile App Developer|Technology & Software|Mobile|Android Developer;iOS Developer|Mobile app development;Android development;iOS development|||D|full_time;contract;freelance
Data Analyst|Technology & Software|Data|BI Analyst;MIS Executive|Data analytics;SQL;Excel;Power BI;Python|||D|full_time;contract;freelance
Data Scientist|Technology & Software|Data|ML Engineer|Data science;Machine learning;Python;SQL|M.Sc/B.Tech preferred|||full_time;contract
DevOps Engineer|Technology & Software|Infrastructure|SRE;Cloud Engineer|DevOps;Docker;Kubernetes;AWS|||D|full_time;contract
QA Tester|Technology & Software|Testing|Software Tester;QA Engineer|Software testing;QA automation|||D|full_time;contract;freelance
IT Support Technician|Technology & Software|Support|Helpdesk Executive;Desktop Support|IT support;Technical support;Computer repair;Network administration|Diploma or practical experience|||full_time;contract
Cybersecurity Analyst|Technology & Software|Security|Security Analyst|Cybersecurity;Network administration|||D|full_time;contract
AI Automation Specialist|Emerging & Other|AI|Prompt Engineer;Automation Consultant|AI workflow automation;Prompt engineering;n8n;Zapier;No-code development|||D|freelance;contract;full_time
Robotics Technician|Emerging & Other|Robotics|Robotics Engineer|Robotics;IoT;Electronics engineering|Diploma/B.Tech||D|full_time;contract
Drone Operator|Emerging & Other|Drones|Drone Pilot|Drone operation;Photography;Videography|Drone pilot certificate|DGCA remote pilot certificate (where required)||contract;freelance;temporary
Graphic Designer|Design & Creative|Visual|Graphic Artist;Visual Designer|Graphic design;Canva;Adobe Photoshop;Adobe Illustrator;Social media design;Logo design|Portfolio-based|||freelance;full_time;part_time;contract
UI/UX Designer|Design & Creative|Product design|Product Designer;UX Designer|UI design;UX design;Figma;Web design|Portfolio-based|||full_time;contract;freelance
Video Editor|Design & Creative|Video|Reel Editor;Post-production Editor|Video editing;Motion graphics;Adobe Photoshop|Portfolio-based|||freelance;full_time;contract
Photographer|Design & Creative|Photo|Wedding Photographer;Product Photographer|Photography;Photo editing|Portfolio-based|||freelance;contract;temporary
Videographer|Design & Creative|Video|Cinematographer|Videography;Video editing|Portfolio-based|||freelance;contract;temporary
Animator|Design & Creative|Animation|2D Animator;3D Animator|Animation;Motion graphics;3D modelling|||D|freelance;full_time;contract
Interior Designer|Design & Creative|Spaces|Interior Decorator|Interior design;AutoCAD;3D rendering|Diploma/B.Des preferred|||freelance;full_time;contract
Fashion Designer|Tailoring & Fashion|Design|Boutique Designer|Fashion design;Pattern making;Tailoring|||D|freelance;full_time
Digital Marketer|Marketing & Sales|Digital|Digital Marketing Executive|Digital marketing;SEO;Google Ads;Meta Ads;Social media marketing;Content marketing|||D|full_time;freelance;contract
Social Media Manager|Marketing & Sales|Digital|Social Media Executive;Community Manager|Social media marketing;Content writing;Social media design;Community management|||full_time;freelance;part_time
SEO Specialist|Marketing & Sales|Digital|SEO Executive|SEO;Content marketing;Data analytics|||full_time;freelance;contract
Sales Executive|Marketing & Sales|Sales|Sales Representative;Salesperson|B2B sales;B2C sales;Lead generation;Customer acquisition|||full_time;part_time
Business Development Executive|Marketing & Sales|Sales|BDE;BDM|Business development;Lead generation;Account management|||D|full_time
Telecaller|Customer Service & Support|Calling|Tele-sales Executive|Telecalling;Lead generation;Hindi;English|12th pass sufficient|||full_time;part_time
Content Writer|Writing & Communication|Writing|Blogger;Article Writer|Content writing;Blog writing;SEO;Proofreading|||freelance;full_time;part_time
Copywriter|Writing & Communication|Writing|Ad Copywriter|Copywriting;Advertising;Content writing|||freelance;full_time
Translator|Writing & Communication|Language|Interpreter;Language Expert|Translation;Interpretation;Foreign language translation|Language proficiency||freelance;contract;part_time
Transcriptionist|Writing & Communication|Language|Typist|Transcription;Subtitling;Data entry|||freelance;part_time
Journalist|Writing & Communication|Media|Reporter|Journalism;Editing;Research writing|||full_time;freelance
Virtual Assistant|Business & Management|Admin|VA;Remote Assistant|Virtual assistance;Administrative assistance;Data entry;Email support|||freelance;part_time;contract
Data Entry Operator|Business & Management|Admin|Typist;DEO|Data entry;Excel;Administrative assistance|10th/12th pass sufficient|||full_time;part_time;freelance
Office Administrator|Business & Management|Admin|Office Assistant;Admin Executive|Office management;Administrative assistance;Executive assistance|||full_time
HR Executive|Business & Management|HR|HR Generalist;Recruiter|Human resources;Recruitment;Talent acquisition;Payroll management|||D|full_time;contract
Project Manager|Business & Management|Management|Programme Manager|Project management;Business analysis;Operations management|||D|full_time;contract
Business Analyst|Business & Management|Management|BA|Business analysis;Data analytics;Documentation|||D|full_time;contract
Management Consultant|Business & Management|Consulting|Consultant|Consulting;Business strategy;Financial analysis|||D|contract;freelance
Operations Manager|Business & Management|Management|Operations Executive|Operations management;Supply chain management;Inventory management|||D|full_time
Procurement Executive|Business & Management|Supply chain|Purchase Executive|Procurement;Inventory management;Supply chain management|||D|full_time
Accountant|Finance & Legal|Accounts|Accounts Executive;Book Keeper|Accounting;Bookkeeping;Tally;GST accounting;Excel|B.Com preferred|||full_time;part_time;contract;freelance
Chartered Accountant|Finance & Legal|Audit & Tax|CA|Auditing;Taxation;Financial reporting;Compliance|CA qualification|ICAI membership|D,R|full_time;contract;freelance
GST Practitioner|Finance & Legal|Tax|Tax Consultant|GST accounting;Taxation;Tally|||freelance;part_time;contract
Banker|Finance & Legal|Banking|Bank Officer;Relationship Manager|Banking;Customer relationship management;Financial planning|Graduate||D|full_time
Insurance Agent|Finance & Legal|Insurance|Insurance Advisor|Insurance;B2C sales;Customer acquisition|12th pass + IRDAI exam|IRDAI licence|R|full_time;part_time;freelance
Financial Analyst|Finance & Legal|Analysis|Investment Analyst|Financial analysis;Financial modelling;Excel;Investment analysis|||D|full_time;contract
Lawyer|Finance & Legal|Legal|Advocate;Attorney|Legal research;Legal drafting;Contract review;Corporate law|LL.B|Bar Council enrolment|D,R|full_time;contract;freelance
Paralegal|Finance & Legal|Legal|Legal Assistant|Paralegal services;Legal research;Legal drafting|Law student/graduate preferred|||full_time;part_time;contract
Company Secretary|Finance & Legal|Compliance|CS|Company secretarial support;Compliance;Legal drafting|CS qualification|ICSI membership|D,R|full_time;contract
Doctor|Healthcare & Medical|Clinical|Physician;MBBS Doctor;General Practitioner|General medicine;Patient care;Medical assistance|MBBS|NMC/State Medical Council registration|D,R|full_time;part_time;contract
Specialist Doctor|Healthcare & Medical|Clinical|Consultant Physician;Surgeon|Surgery;Paediatrics;Gynaecology;General medicine|MD/MS|NMC registration|D,R|full_time;part_time;contract
Dentist|Healthcare & Medical|Dental|Dental Surgeon|Dentistry;Dental assistance;Patient care|BDS|Dental Council registration|D,R|full_time;part_time;contract
Registered Nurse|Healthcare & Medical|Nursing|Staff Nurse;Nursing Officer|Registered nursing;General nursing;Patient care;First aid|GNM/B.Sc Nursing|State Nursing Council registration|D,R|full_time;part_time;contract
Nursing Assistant|Healthcare & Medical|Nursing|Ward Boy;Ward Attendant;Healthcare Assistant|Patient care;Medical assistance;First aid|ANM/Auxiliary nursing course or practical experience|||full_time;part_time;contract
Home Nurse|Healthcare & Medical|Home care|Home Health Aide|Home healthcare;Patient care;Elderly care;First aid|GNM/ANM or training|||full_time;part_time;contract;temporary
Pharmacist|Healthcare & Medical|Pharmacy|Chemist;Medical Store Assistant|Pharmacy;Medical assistance|D.Pharm/B.Pharm|State Pharmacy Council registration|D,R|full_time;part_time
Lab Technician|Healthcare & Medical|Diagnostics|Phlebotomist;DMLT|Laboratory technology;Medical laboratory testing|DMLT/BMLT||D|full_time;part_time;contract
Radiology Technician|Healthcare & Medical|Diagnostics|X-ray Technician|Radiology;Medical imaging|Diploma in radiology||D|full_time;contract
Physiotherapist|Healthcare & Medical|Therapy|Physio|Physiotherapy;Patient care|BPT|State physiotherapy council registration|D,R|full_time;part_time;contract
Dietician|Healthcare & Medical|Nutrition|Nutritionist|Dietetics;Nutrition counselling|B.Sc Nutrition||D|full_time;part_time;freelance
Medical Coder|Healthcare & Medical|Admin|Medical Biller|Medical coding;Medical billing|Coding certification preferred|||full_time;contract
Counsellor|Healthcare & Medical|Mental health|Psychologist;Therapist|Mental health counselling;Care coordination|M.A./M.Sc Psychology|RCI registration (clinical)|D|full_time;part_time;freelance
Ambulance Assistant|Healthcare & Medical|Emergency|EMT;Paramedic|Emergency medical assistance;First aid|EMT training|||full_time;contract
Veterinary Assistant|Agriculture & Environment|Animal care|Vet Helper|Veterinary care;Animal husbandry;Pet grooming|Practical experience sufficient|||full_time;part_time
School Teacher|Education & Training|School|Primary Teacher;PRT;TGT;PGT|School teaching;Primary teaching;Secondary teaching;English tutoring;Mathematics tutoring|B.Ed|CTET/TET where required|D|full_time;part_time;contract
Home Tutor|Education & Training|Tutoring|Private Tutor;Online Tutor|Mathematics tutoring;Science tutoring;English tutoring;Online tutoring;Test preparation|Subject knowledge|||part_time;freelance;hourly
Professor|Education & Training|Higher education|Lecturer;Assistant Professor|Higher education teaching;Curriculum development;Academic counselling|M.A./M.Sc + NET/PhD|UGC NET|D|full_time;part_time;contract
Preschool Teacher|Education & Training|Early years|Montessori Teacher;Nursery Teacher|Preschool teaching;Early childhood education;Childcare|NTT/Montessori diploma||D|full_time;part_time
Special Educator|Education & Training|Special needs|Special Needs Teacher|Special education;Childcare;Early childhood education|B.Ed Special Education|RCI licence|D,R|full_time;part_time;contract
Music Teacher|Education & Training|Arts|Singing Teacher;Instrument Teacher|Music teaching;Instrument teaching|Practical experience sufficient|||part_time;freelance;hourly
Art Teacher|Education & Training|Arts|Drawing Teacher|Art teaching;Illustration|Practical experience sufficient|||part_time;freelance;hourly
Corporate Trainer|Education & Training|Training|Soft Skills Trainer|Corporate training;Skill development;Business communication|||contract;freelance;full_time
Coding Instructor|Education & Training|Tech education|Programming Tutor|Coding instruction;Python;JavaScript;Online tutoring|||part_time;freelance;hourly
Career Counsellor|Education & Training|Guidance|Academic Counsellor|Career counselling;Academic counselling|||full_time;part_time;freelance
Daycare Educator|Education & Training|Childcare|Creche Teacher;Childcare Educator|Childcare;Early childhood education;First aid|ECCE training preferred|||full_time;part_time
Civil Engineer|Construction & Engineering|Civil|Site Engineer;Structural Engineer|Civil engineering;AutoCAD;Site supervision;Quantity surveying;Construction management|B.E./B.Tech Civil or Diploma||D|full_time;contract
Mechanical Engineer|Construction & Engineering|Mechanical|Maintenance Engineer|Mechanical engineering;AutoCAD;Maintenance engineering|||D|full_time;contract
Electrical Engineer|Construction & Engineering|Electrical|Power Engineer|Electrical engineering;Maintenance engineering;AutoCAD|||D|full_time;contract
Architect|Construction & Engineering|Architecture|Junior Architect|Architecture;AutoCAD;Revit;BIM;3D rendering|B.Arch|Council of Architecture registration|D,R|full_time;contract;freelance
Quantity Surveyor|Construction & Engineering|Estimation|Estimator;QS|Quantity surveying;AutoCAD;Construction management|Diploma/B.Tech||D|full_time;contract
Land Surveyor|Construction & Engineering|Survey|Total Station Operator|Surveying;AutoCAD|Diploma or practical experience|||contract;full_time;daily_wage
Site Supervisor|Construction & Engineering|Site|Foreman;Construction Supervisor|Site supervision;Construction management;Quality inspection|Practical experience sufficient|||full_time;contract
Mason|Construction & Engineering|Civil labour|Mistri;Bricklayer|Masonry;Tiling|Practical experience sufficient|||daily_wage;contract;temporary
Tiler|Construction & Engineering|Finishing|Tile Fitter|Tiling;Masonry|Practical experience sufficient|||daily_wage;contract;temporary
House Painter|Construction & Engineering|Finishing|Painter;Wall Painter|Painting|Practical experience sufficient|||daily_wage;contract;temporary
Carpenter|Skilled Trades|Wood|Furniture Maker;Woodworker|Carpentry;Carpenter|Practical experience sufficient|||daily_wage;contract;temporary;full_time
Welder|Skilled Trades|Metal|Arc Welder;Fabrication Welder|Welding;Welder;Steel fabrication;Fabrication|ITI Welder preferred|||daily_wage;contract;full_time
Plumber|Skilled Trades|Plumbing|Pipe Fitter|Plumbing;Plumber|ITI preferred|||daily_wage;contract;temporary;full_time
Electrician|Skilled Trades|Electrical|House Electrician;Wireman|Electrician;Electrical installation;Solar panel installation|ITI Electrician preferred|Wireman licence (state electrical board) where required|R|daily_wage;contract;full_time;temporary
AC Technician|Skilled Trades|Appliances|AC Mechanic;HVAC Technician|AC technician;HVAC installation;HVAC maintenance;Appliance repair|ITI/Diploma or practical experience|||daily_wage;contract;full_time
Appliance Repair Technician|Skilled Trades|Appliances|Washing Machine Mechanic;Fridge Mechanic|Appliance repair;Refrigerator technician|Practical experience sufficient|||daily_wage;contract;full_time
Mobile Repair Technician|Skilled Trades|Electronics|Phone Repair Expert|Mobile repair;Computer repair|Practical experience sufficient|||full_time;contract;freelance
Auto Mechanic|Skilled Trades|Automobile|Garage Mechanic;Two-wheeler Mechanic|Mechanic;Automobile technician|ITI preferred|||full_time;daily_wage;contract
CCTV Installer|Skilled Trades|Security systems|Security System Technician|CCTV installation;Electrical installation;Network administration|||contract;daily_wage;full_time
Solar Installer|Skilled Trades|Renewable|Solar Technician|Solar panel installation;Electrical installation|ITI/Suryamitra training preferred|||contract;daily_wage;full_time
Machine Operator|Skilled Trades|Manufacturing|CNC Operator;Lathe Operator|Machine operation;Industrial maintenance|ITI preferred|||full_time;contract
Locksmith|Skilled Trades|Security|Key Maker|Locksmith|Practical experience sufficient|||daily_wage;contract;freelance
Pest Control Technician|Skilled Trades|Services|Pest Control Worker|Pest-control services|Training provided|||full_time;daily_wage;contract
Heavy Equipment Operator|Construction & Engineering|Machinery|JCB Operator;Crane Operator|Heavy machinery operation;Equipment operation|Heavy motor vehicle licence|HMV licence / crane operator certificate||full_time;daily_wage;contract
Chef|Hospitality & Food|Kitchen|Head Cook;Sous Chef|Professional chef;Cooking;Menu planning;Food safety;Catering|Culinary diploma preferred|FSSAI food safety training||full_time;part_time;contract
Cook|Hospitality & Food|Kitchen|Home Cook;Rasoiya;Maharaj|Cooking;Food preparation;Cooking assistance|Practical experience sufficient|||full_time;part_time;daily_wage
Baker|Hospitality & Food|Bakery|Pastry Chef;Cake Maker|Baking;Pastry making;Food safety|Practical experience sufficient|||full_time;part_time;contract
Kitchen Helper|Hospitality & Food|Kitchen|Commis;Dishwasher|Kitchen assistance;Food preparation|Practical experience sufficient|||full_time;part_time;daily_wage
Waiter|Hospitality & Food|Service|Steward;Restaurant Server|Restaurant service|Practical experience sufficient|||full_time;part_time;temporary
Bartender|Hospitality & Food|Beverage|Mixologist|Bartending|Bartending course preferred|Excise licence rules vary by state||full_time;part_time;temporary
Barista|Hospitality & Food|Beverage|Coffee Maker|Barista;Customer support|Practical experience sufficient|||full_time;part_time
Hotel Front Desk Executive|Hospitality & Food|Hotel|Receptionist;Guest Relations|Front desk operations;Reception;Hotel management;Customer support|Hotel management diploma preferred|||full_time;part_time
Hotel Housekeeping Staff|Hospitality & Food|Hotel|Room Attendant|Housekeeping;Domestic cleaning;Laundry|Practical experience sufficient|||full_time;part_time
Catering Staff|Hospitality & Food|Catering|Catering Helper|Catering;Event catering;Food preparation|Practical experience sufficient|||temporary;daily_wage;part_time
Restaurant Manager|Hospitality & Food|Management|Captain|Restaurant management;Restaurant service;Hotel management|||full_time
Babysitter|Domestic & Personal Services|Childcare|Child Minder|Babysitting;Childcare|Practical experience sufficient|||part_time;temporary;hourly
Nanny|Domestic & Personal Services|Childcare|Aaya;Child Caretaker;Nanny Services|Nanny services;Childcare;Cooking assistance;First aid|Practical experience sufficient|||full_time;part_time
Housekeeper|Domestic & Personal Services|Household|Maid;Domestic Helper;Bai|Housekeeping;Domestic cleaning;Home assistance;Laundry|Practical experience sufficient|||full_time;part_time;daily_wage
Caregiver|Domestic & Personal Services|Elder care|Elderly Attendant;Senior Caretaker|Caregiving;Elderly care;Elderly companionship;Patient care|Training preferred|||full_time;part_time
House Cook|Domestic & Personal Services|Household|Domestic Cook|Cooking;Cooking assistance;Menu planning|Practical experience sufficient|||full_time;part_time
Personal Driver|Domestic & Personal Services|Driving|Chauffeur;Family Driver|Driver services;Chauffeur services;Driving|Valid driving licence|Driving licence (LMV)||full_time;part_time
Cleaner|Domestic & Personal Services|Cleaning|Sweeper;Cleaning Staff|Domestic cleaning;Housekeeping|Practical experience sufficient|||full_time;part_time;daily_wage
Laundry Attendant|Domestic & Personal Services|Laundry|Dhobi;Ironing Worker|Laundry;Ironing|Practical experience sufficient|||full_time;part_time;daily_wage
Pet Sitter|Domestic & Personal Services|Pets|Dog Walker;Pet Caretaker|Pet sitting;Dog walking;Pet grooming|Practical experience sufficient|||part_time;temporary;hourly
Home Organiser|Domestic & Personal Services|Household|Declutter Expert|Home organisation;Housekeeping|||freelance;part_time;temporary
Security Guard|Security & Facility Management|Security|Watchman;Gatekeeper|Security guard;Access control;CCTV monitoring;Security guarding|PSARA training preferred|PSARA licence (agency-level) / guard training||full_time;contract
Facility Manager|Security & Facility Management|Facility|Building Manager|Facility management;Building maintenance;Property maintenance|||D|full_time;contract
Maintenance Worker|Security & Facility Management|Maintenance|Handyman;Maintenance Technician|Building maintenance;Property maintenance;Plumbing;Electrician|Practical experience sufficient|||full_time;daily_wage;contract
Fire Safety Officer|Security & Facility Management|Safety|Fireman|Fire safety;Firefighting;Safety inspection|Fire safety course|State fire service certification|R|full_time;contract
Safety Officer|Security & Facility Management|Safety|EHS Officer|Occupational safety;Safety inspection;Compliance|Diploma in industrial safety||D|full_time;contract
Gardener|Skilled Trades|Gardening|Mali;Garden Worker|Gardening;Landscaping;Horticulture|Practical experience sufficient|||full_time;part_time;daily_wage
Landscape Designer|Skilled Trades|Gardening|Landscaper|Landscaping;Gardening;Horticulture|||freelance;contract
Delivery Partner|Transport & Logistics|Last mile|Delivery Boy;Courier|Delivery driving;Two-wheeler delivery;Food delivery;Route planning|Driving licence|Two-wheeler driving licence||full_time;part_time;daily_wage;temporary
Truck Driver|Transport & Logistics|Heavy vehicles|HMV Driver|Truck driving;Commercial driving;Route planning|HMV licence|Heavy motor vehicle licence||full_time;contract
Commercial Driver|Transport & Logistics|Driving|Cab Driver;Taxi Driver|Commercial driving;Driving;Route planning|Driving licence|Driving licence + badge||full_time;part_time;contract
Warehouse Associate|Transport & Logistics|Warehouse|Warehouse Worker;Godown Helper|Warehouse operations;Inventory handling;Packaging;Loading and unloading|Practical experience sufficient|||full_time;daily_wage;temporary
Forklift Operator|Transport & Logistics|Warehouse|Reach Truck Operator|Forklift operation;Warehouse operations|Forklift certificate preferred|||full_time;contract
Logistics Coordinator|Transport & Logistics|Coordination|Dispatch Executive|Logistics coordination;Dispatch management;Supply chain operations|||full_time
Fleet Manager|Transport & Logistics|Management|Transport Manager|Fleet management;Route planning;Dispatch management|||full_time
Loader|Transport & Logistics|Labour|Hamal;Porter|Loading and unloading;General labour|Practical experience sufficient|||daily_wage;temporary
Packer|Transport & Logistics|Packaging|Packing Staff|Packaging;Warehouse labour|Practical experience sufficient|||daily_wage;full_time;temporary
Farmer|Agriculture & Environment|Farming|Kisan;Cultivator|Farming;Crop management;Irrigation|Practical experience sufficient|||full_time;daily_wage;temporary
Agricultural Labourer|Agriculture & Environment|Farm labour|Farm Worker;Khet Mazdoor|Agricultural labour;Farming|Practical experience sufficient|||daily_wage;temporary
Tractor Driver|Agriculture & Environment|Machinery|Farm Equipment Operator|Farm equipment operation;Agricultural machinery maintenance|Driving licence|||full_time;daily_wage;temporary
Dairy Worker|Agriculture & Environment|Animal husbandry|Gwala;Cattle Caretaker|Dairy farming;Animal husbandry|Practical experience sufficient|||full_time;daily_wage
Poultry Worker|Agriculture & Environment|Animal husbandry|Poultry Farm Helper|Poultry farming;Animal husbandry|Practical experience sufficient|||full_time;daily_wage
Horticulturist|Agriculture & Environment|Horticulture|Nursery Worker|Horticulture;Gardening;Soil testing|Diploma preferred|||full_time;contract
Environmental Consultant|Agriculture & Environment|Environment|Sustainability Consultant|Environmental consulting;Sustainability consulting;Waste management|||D|contract;freelance
Waste Management Worker|Agriculture & Environment|Waste|Recycling Operator|Waste management;Recycling operations|Practical experience sufficient|||full_time;daily_wage;contract
Tailor|Tailoring & Fashion|Garments|Darzi;Master Tailor|Tailoring;Stitching;Alterations;Pattern making|Practical experience sufficient|||full_time;part_time;freelance;daily_wage
Embroidery Artisan|Tailoring & Fashion|Garments|Zari Worker;Aari Worker|Embroidery;Stitching|Practical experience sufficient|||freelance;full_time;daily_wage
Boutique Assistant|Tailoring & Fashion|Retail|Fashion Assistant|Boutique management;Retail sales;Alterations|||full_time;part_time
Beautician|Beauty & Wellness|Beauty|Beauty Therapist|Beautician services;Skin care;Nail artistry|Beauty course preferred|||full_time;part_time;freelance
Makeup Artist|Beauty & Wellness|Makeup|MUA;Bridal Makeup Artist|Makeup artistry;Bridal makeup;Hair styling|Practical experience sufficient|||freelance;part_time;temporary
Hair Stylist|Beauty & Wellness|Hair|Hairdresser|Hair styling;Hair cutting;Hair colouring|Practical experience sufficient|||full_time;part_time;freelance
Barber|Beauty & Wellness|Hair|Nai;Gents Hair Cutter|Hair cutting;Hair styling|Practical experience sufficient|||full_time;part_time;daily_wage
Spa Therapist|Beauty & Wellness|Spa|Masseur;Massage Therapist|Spa therapy;Massage therapy|Spa therapy certificate||full_time;part_time
Fitness Trainer|Beauty & Wellness|Fitness|Gym Trainer;Personal Trainer|Personal training;Fitness coaching|Certification preferred|Fitness trainer certification||full_time;part_time;freelance
Yoga Instructor|Beauty & Wellness|Yoga|Yoga Teacher|Yoga instruction;Wellness coaching|Yoga certification preferred|||part_time;freelance;full_time
Salon Manager|Beauty & Wellness|Management|Salon Supervisor|Salon management;Customer support|||full_time
Event Planner|Events & Entertainment|Planning|Event Manager;Wedding Planner|Event planning;Event management;Wedding planning;Event coordination|||full_time;freelance;contract
Event Staff|Events & Entertainment|Staffing|Event Helper;Usher|Event staffing;Temporary staffing;Customer support|Practical experience sufficient|||temporary;daily_wage;part_time
DJ|Events & Entertainment|Music|Disc Jockey|DJ services;Sound engineering;Music production|Practical experience sufficient|||freelance;temporary
Sound Engineer|Events & Entertainment|Technical|Audio Technician|Sound engineering;Lighting operation;Stage management|||freelance;contract;temporary
Dancer|Events & Entertainment|Performance|Choreographer|Dance;Choreography;Live performance|Practical experience sufficient|||freelance;temporary;part_time
Musician|Events & Entertainment|Performance|Singer;Instrumentalist|Live performance;Music production;Instrument teaching|Practical experience sufficient|||freelance;temporary;part_time
Actor|Events & Entertainment|Performance|Model;Voice Artist|Acting;Live performance|Portfolio-based|||freelance;temporary;contract
Anchor|Events & Entertainment|Hosting|Emcee;Host|Emceeing;Hosting;Business communication|||freelance;temporary
Event Decorator|Events & Entertainment|Decor|Stage Decorator|Event decoration;Set design|Practical experience sufficient|||freelance;temporary;daily_wage
Customer Support Executive|Customer Service & Support|Support|Customer Care Executive;CSR|Customer support;Chat support;Email support;Complaint resolution;English;Hindi|12th pass sufficient|||full_time;part_time
Call Centre Agent|Customer Service & Support|Support|BPO Executive|Call centre operations;Customer support;Hindi;English|12th pass sufficient|||full_time
Receptionist|Customer Service & Support|Front desk|Front Office Executive|Reception;Front desk assistance;Customer support|12th pass sufficient|||full_time;part_time
Customer Success Manager|Customer Service & Support|Success|Account Success|Customer success;Client servicing;Account management|||D|full_time
Shop Assistant|Retail & Sales Floor|Store|Salesman;Sales Associate|Retail sales;Counter sales;Billing;Stock replenishment|Practical experience sufficient|||full_time;part_time;daily_wage
Cashier|Retail & Sales Floor|Store|Billing Executive|Cash handling;Billing;Retail sales|10th/12th pass sufficient|||full_time;part_time
Store Manager|Retail & Sales Floor|Management|Showroom Manager|Store management;Retail sales;Visual merchandising;Inventory management|||full_time
Visual Merchandiser|Retail & Sales Floor|Store|VM Executive|Visual merchandising;Retail sales|||full_time;contract
Field Sales Executive|Retail & Sales Floor|Field|Door-to-door Sales|Door-to-door sales;B2C sales;Lead generation|Practical experience sufficient|||full_time;part_time
Research Assistant|Emerging & Other|Research|Researcher|Research assistance;Survey operations;Data entry|||part_time;freelance;contract
Survey Enumerator|Emerging & Other|Research|Field Surveyor|Survey operations;Data labelling|Practical experience sufficient|||temporary;daily_wage;contract
Mystery Shopper|Emerging & Other|Research|Secret Shopper|Mystery shopping;Product testing|||temporary;freelance
General Labourer|Emerging & Other|Labour|Helper;Coolie;Mazdoor|General labour;Loading and unloading;Warehouse labour|Practical experience sufficient|||daily_wage;temporary
Temp Staff|Emerging & Other|Staffing|Temporary Worker|Temporary staffing;General labour;Event staffing|Practical experience sufficient|||temporary;daily_wage
Tour Guide|Languages & Local Services|Tourism|Local Guide|Local guide services;English;Hindi|Practical experience sufficient|Guide licence (Ministry of Tourism / state) where required||freelance;part_time;temporary
Sign Language Interpreter|Languages & Local Services|Language|ISL Interpreter|Sign language interpretation;Interpretation|ISL training|RCI registration||freelance;part_time;contract
`.trim().split("\n");

export const EMPLOYMENT_TYPE_LABELS: Record<string, string> = {
  freelance: "Freelance", full_time: "Full-time", part_time: "Part-time", temporary: "Temporary",
  contract: "Contract", hourly: "Hourly", daily_wage: "Daily wage",
};
