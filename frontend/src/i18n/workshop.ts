import { useLanguage } from './LanguageProvider';
const words = {
  en: { admin:'Admin workspace', mechanics:'Mechanics', machines:'Machines', jobs:'Work activity', active:'Active', pending:'Pending approval', disabled:'Disabled',
    approve:'Activate account', edit:'Edit', remove:'Delete', add:'Add machine', save:'Save changes', cancel:'Cancel', name:'Name', username:'Username',
    mobile:'Mobile', specialization:'Specialization', code:'Machine code', condition:'Condition', notes:'Notes', available:'Available', inUse:'In use',
    maintenance:'Maintenance', assign:'Assign work', title:'Work description', machine:'Machine', mechanic:'Mechanic', start:'Start work',
    complete:'Complete work', assigned:'Assigned', working:'Working', completed:'Completed', register:'Register as mechanic',
    setup:'Set up admin', password:'Password', fullName:'Full name', garage:'Garage ID', login:'Sign in', adminLogin:'Admin / mechanic sign in',
    mechanicDashboard:'Mechanic dashboard', mechanicWelcome:'Manage all customer records, bookings, service orders and invoices.',
    approvalInfo:'New mechanic accounts require admin approval before sign in.', noData:'No records yet.', deleteConfirm:'Delete this machine?',
    overview:'Workshop overview', activeMechanics:'Active mechanics', pendingAccounts:'Pending accounts', machineCount:'Machines', workingJobs:'Work in progress',
    recent:'Recent activity', welcome:'Manage two-wheeler service operations, mechanics and workshop equipment.', setupInfo:'Use a password of at least 6 characters.', all:'All activity',
    userDirectory:'User directory', addUser:'Add user', totalUsers:'Total users', totalCustomers:'Total customers', address:'Address', kind:'User type',
    demo:'Demo workspace', openDemo:'Open admin demo', resetDemo:'Reset demo data', demoHint:'Local sample data. Active mechanics can sign in as ravi, imran or neha with the same password.' },
  gu: { admin:'એડમિન કાર્યસ્થળ', mechanics:'મિકેનિક', machines:'મશીનો', jobs:'કામની પ્રવૃત્તિ', active:'સક્રિય', pending:'મંજૂરી બાકી', disabled:'નિષ્ક્રિય',
    approve:'એકાઉન્ટ સક્રિય કરો', edit:'ફેરફાર', remove:'કાઢી નાખો', add:'મશીન ઉમેરો', save:'ફેરફાર સાચવો', cancel:'રદ કરો', name:'નામ', username:'વપરાશકર્તા નામ',
    mobile:'મોબાઇલ', specialization:'વિશેષતા', code:'મશીન કોડ', condition:'સ્થિતિ', notes:'નોંધ', available:'ઉપલબ્ધ', inUse:'ઉપયોગમાં',
    maintenance:'જાળવણી', assign:'કામ સોંપો', title:'કામનું વર્ણન', machine:'મશીન', mechanic:'મિકેનિક', start:'કામ શરૂ કરો',
    complete:'કામ પૂર્ણ કરો', assigned:'સોંપેલ', working:'કામ ચાલુ', completed:'પૂર્ણ', register:'મિકેનિક તરીકે નોંધણી',
    setup:'એડમિન બનાવો', password:'પાસવર્ડ', fullName:'પૂરું નામ', garage:'ગેરેજ નંબર', login:'લોગિન', adminLogin:'એડમિન / મિકેનિક લોગિન',
    mechanicDashboard:'મિકેનિક ડેશબોર્ડ', mechanicWelcome:'તમામ ગ્રાહકો, બુકિંગ, સર્વિસ ઓર્ડર અને બિલનું સંચાલન કરો.',
    approvalInfo:'નવા મિકેનિકને લોગિન પહેલાં એડમિનની મંજૂરી જરૂરી છે.', noData:'હજુ કોઈ રેકોર્ડ નથી.', deleteConfirm:'આ મશીન કાઢી નાખવું છે?',
    overview:'વર્કશોપની ઝલક', activeMechanics:'સક્રિય મિકેનિક', pendingAccounts:'બાકી એકાઉન્ટ', machineCount:'મશીનો', workingJobs:'ચાલુ કામ',
    recent:'તાજેતરની પ્રવૃત્તિ', welcome:'ટુ-વ્હીલર સર્વિસ, મિકેનિક અને વર્કશોપનાં મશીનો સંભાળો.', setupInfo:'ઓછામાં ઓછા 6 અક્ષરનો પાસવર્ડ રાખો.', all:'બધી પ્રવૃત્તિ',
    userDirectory:'વપરાશકર્તા યાદી', addUser:'વપરાશકર્તા ઉમેરો', totalUsers:'કુલ વપરાશકર્તા', totalCustomers:'કુલ ગ્રાહકો', address:'સરનામું', kind:'વપરાશકર્તાનો પ્રકાર',
    demo:'ડેમો કાર્યસ્થળ', openDemo:'એડમિન ડેમો ખોલો', resetDemo:'ડેમો ફરી સેટ કરો', demoHint:'સ્થાનિક નમૂના ડેટા. સક્રિય મિકેનિક એ જ પાસવર્ડથી લોગિન કરી શકે છે.' },
  hi: { admin:'एडमिन कार्यक्षेत्र', mechanics:'मैकेनिक', machines:'मशीनें', jobs:'कार्य गतिविधि', active:'सक्रिय', pending:'मंज़ूरी लंबित', disabled:'निष्क्रिय',
    approve:'खाता सक्रिय करें', edit:'संपादित करें', remove:'हटाएँ', add:'मशीन जोड़ें', save:'बदलाव सहेजें', cancel:'रद्द करें', name:'नाम', username:'उपयोगकर्ता नाम',
    mobile:'मोबाइल', specialization:'विशेषज्ञता', code:'मशीन कोड', condition:'स्थिति', notes:'नोट', available:'उपलब्ध', inUse:'उपयोग में',
    maintenance:'रखरखाव', assign:'काम सौंपें', title:'काम का विवरण', machine:'मशीन', mechanic:'मैकेनिक', start:'काम शुरू करें',
    complete:'काम पूरा करें', assigned:'सौंपा गया', working:'काम जारी', completed:'पूरा', register:'मैकेनिक पंजीकरण',
    setup:'एडमिन बनाएँ', password:'पासवर्ड', fullName:'पूरा नाम', garage:'गैरेज आईडी', login:'लॉगिन', adminLogin:'एडमिन / मैकेनिक लॉगिन',
    mechanicDashboard:'मैकेनिक डैशबोर्ड', mechanicWelcome:'सभी ग्राहकों के रिकॉर्ड, बुकिंग, सर्विस ऑर्डर और बिल प्रबंधित करें।',
    approvalInfo:'नए मैकेनिक को लॉगिन से पहले एडमिन की मंज़ूरी चाहिए।', noData:'अभी कोई रिकॉर्ड नहीं है।', deleteConfirm:'यह मशीन हटाएँ?',
    overview:'वर्कशॉप का अवलोकन', activeMechanics:'सक्रिय मैकेनिक', pendingAccounts:'लंबित खाते', machineCount:'मशीनें', workingJobs:'जारी काम',
    recent:'हाल की गतिविधि', welcome:'दो पहिया सर्विस, मैकेनिक और वर्कशॉप मशीनें प्रबंधित करें।', setupInfo:'कम से कम 6 अक्षरों का पासवर्ड रखें।', all:'सभी गतिविधि',
    userDirectory:'उपयोगकर्ता सूची', addUser:'उपयोगकर्ता जोड़ें', totalUsers:'कुल उपयोगकर्ता', totalCustomers:'कुल ग्राहक', address:'पता', kind:'उपयोगकर्ता प्रकार',
    demo:'डेमो कार्यक्षेत्र', openDemo:'एडमिन डेमो खोलें', resetDemo:'डेमो रीसेट करें', demoHint:'स्थानीय नमूना डेटा। सक्रिय मैकेनिक उसी पासवर्ड से लॉगिन कर सकते हैं।' },
};
export type WorkshopKey = keyof typeof words.en;
export function useWorkshopText() {
  const { language } = useLanguage();
  return (key: WorkshopKey) => words[language][key];
}
