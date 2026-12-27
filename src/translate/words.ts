/**
 * Words and short phrases used in officers' remarks, in both languages. Anything listed is matched as written;
 * the first form on each side is the one that is shown.
 * Kinds: n thing (with its Marathi gender m, f or n), a describes the thing after it, p says what is wrong, v asks for something.
 * Three Marathi forms divided by / are for m, f and n things.
 */
export type Kind = 'n' | 'a' | 'p' | 'v'
export interface Word { kind: Kind; g?: 'm' | 'f' | 'n'; en: string[]; mr: string[] }

const LIST = `
nm|income proof;proof of income|उत्पन्नाचा पुरावा;उत्पन्नाच्या पुराव्याचा;उत्पन्नाचे पुरावे
nm|income certificate|उत्पन्नाचा दाखला;उत्पन्न दाखला;उत्पन्नाचे प्रमाणपत्र;उत्पन्न प्रमाणपत्र
nm|address proof;proof of address;residence proof|पत्त्याचा पुरावा;रहिवासाचा पुरावा;रहिवासी पुरावा
nm|proof of identity;identity proof;id proof|ओळखीचा पुरावा;ओळख पुरावा
nm|age proof;proof of age|वयाचा पुरावा
nn|self-declaration;self declaration;declaration|स्वघोषणापत्र;स्वयंघोषणापत्र;स्वघोषणापत्रावर;स्वघोषणापत्राची
nn|documents|कागदपत्रे
nn|document|कागदपत्र;कागदपत्राचे;कागदपत्राची;कागदपत्रावर;कागदपत्रावरील
nm|proof|पुरावा;पुरावे
nn|certificate|प्रमाणपत्र;प्रमाणपत्रे;प्रमाणपत्रावर;प्रमाणपत्रावरील;प्रमाणपत्राची
nm|certificate|दाखला;दाखले;दाखल्यावर;दाखल्यावरील;दाखल्याची
nm|7/12 extract;7/12;land record extract|7/12 उतारा;सातबारा;सातबारा उतारा;7/12
nf|ration card|शिधापत्रिका;रेशन कार्ड;रेशनकार्ड;शिधापत्रिकेवर;शिधापत्रिकेवरील
nn|Aadhaar card;aadhaar;aadhar card;aadhar;adhar card|आधार कार्ड;आधारकार्ड;आधार कार्डावर;आधार कार्डावरील;आधार
nn|PAN card;pan|पॅन कार्ड;पॅनकार्ड;पॅन
nn|voter ID card;voter id;voter card|मतदार ओळखपत्र
nn|identity card|ओळखपत्र
nn|salary slip;salary slips;pay slip;salary certificate|पगारपत्रक;पगारपत्रके;पगार पत्रक;वेतन चिठ्ठी;पगाराचा दाखला
nn|bank passbook;passbook;bank statement|बँक पासबुक;पासबुक
nn|electricity bill;light bill|वीज बिल;लाईट बिल
nf|rent receipt|भाडे पावती
nn|rent agreement|भाडेकरार पत्र;भाडेकरार
nm|school leaving certificate;leaving certificate|शाळा सोडल्याचा दाखला;शाळा सोडल्याचे प्रमाणपत्र
nm|birth certificate|जन्म दाखला;जन्माचा दाखला;जन्म प्रमाणपत्र
nm|residence certificate;domicile certificate;domicile|रहिवासी दाखला;अधिवास प्रमाणपत्र;डोमिसाईल
nn|Form 16|फॉर्म 16;फॉर्म नंबर 16
nn|income tax return;tax return;itr|आयकर विवरणपत्र;आयकर रिटर्न
nn|affidavit|प्रतिज्ञापत्र;शपथपत्र
nm|Talathi report|तलाठी अहवाल;तलाठ्यांचा अहवाल;तलाठ्याचा अहवाल;तलाठी यांचा अहवाल
nm|circle officer’s report;circle officer report|मंडळ अधिकारी अहवाल;मंडळ अधिकाऱ्यांचा अहवाल
nm|enquiry report;inquiry report|चौकशी अहवाल;चौकशीचा अहवाल
nm|report|अहवाल
nf|local enquiry;field enquiry;local inquiry|स्थानिक चौकशी
nf|enquiry;inquiry;verification|चौकशी;पडताळणी
nm|site inspection report;panchnama|पंचनामा
nf|marksheet;mark sheet|गुणपत्रिका
nf|receipt|पावती
nn|page;pages|पान;पाने;पानाचे
nm|bottom of the page;bottom;bottom edge;bottom part|पानाचा खालचा भाग;खालचा भाग;खालची कडा;खालील भाग
nm|top of the page;top part;top edge|पानाचा वरचा भाग;वरचा भाग;वरची कडा
nf|true copy|सत्यप्रत;सत्य प्रत
nf|correction|दुरुस्ती
a|father-name|वडिलांच्या नावाचा/वडिलांच्या नावाची/वडिलांच्या नावाचे
nf|copy|प्रत;प्रती;कॉपी
nn|scan|स्कॅन
nn|text;letters|अक्षर;अक्षरे;मजकूर
nm|photo;photograph;image;picture|फोटो;छायाचित्र;फोटोचा
nm|face|चेहरा
nf|file|फाइल;फाईल
nf|signature;sign|सही;स्वाक्षरी;सह्या
nm|stamp;seal|शिक्का;शिक्के
nf|Talathi’s signature;talathi signature;signature of talathi|तलाठ्यांची सही;तलाठी यांची सही;तलाठ्याची सही;तलाठी सही
nf|applicant’s signature;applicant signature;applicants signature;signature of applicant|अर्जदाराची सही;अर्जदाराची स्वाक्षरी
nn|applicant’s name;applicant name;name of applicant;candidate name;student name|अर्जदाराचे नाव
nn|father’s name;father name;fathers name;name of father|वडिलांचे नाव
nn|husband’s name;husband name|पतीचे नाव
nn|mother’s name;mother name|आईचे नाव
nn|full name;complete name|पूर्ण नाव;संपूर्ण नाव
nn|name in the application;name in the form;name in form;name in application|अर्जातील नाव
nn|name on the document;name on document;name on the certificate|कागदपत्रावरील नाव;दाखल्यावरील नाव;त्यावरील नाव
nn|name|नाव;नावाचे;नावे
nn|surname|आडनाव
nn|spelling of the name;name spelling;spelling of name|नावाचे स्पेलिंग
nn|spelling|स्पेलिंग;शुद्धलेखन
nm|date;issue date;date of issue|दिनांक;तारीख
nf|date of birth;birth date;dob|जन्मतारीख;जन्म तारीख;जन्मदिनांक
nf|validity|वैधता;मुदत
nn|financial year|आर्थिक वर्ष
nn|year|वर्ष
nm|address|पत्ता
nn|age|वय
nn|annual income;yearly income;total income|वार्षिक उत्पन्न;एकूण उत्पन्न
nn|income in the form;income in form;income in application|अर्जातील उत्पन्न
nn|family income|कुटुंबाचे उत्पन्न
nn|income;income amount|उत्पन्न;उत्पन्नाची रक्कम
nf|amount;figure;figures|रक्कम;आकडा;आकडे
nf|entry;details;information;data|नोंद;माहिती;नोंदी
nm|application;form|अर्ज
nm|mobile number;phone number|मोबाईल क्रमांक;मोबाइल नंबर
nm|number|क्रमांक;नंबर
nn|translation;marathi translation|भाषांतर;मराठी भाषांतर;भाषांतराची प्रत
nm|format|नमुना
nm|reason|कारण
nf|error;errors;mistake|त्रुटी;चूक;चुका
nm|difference|फरक;तफावत
nm|difference in the name;name mismatch;difference in name|नावात फरक;नावात तफावत
nf|mistake in the name;mistake in name|नावात चूक
nm|difference in income;income mismatch|उत्पन्नात फरक;उत्पन्नात तफावत
nm|difference in the amount;amount mismatch|रकमेत फरक;रकमेत तफावत
nm|difference in the address;address mismatch|पत्त्यात फरक;पत्त्यात तफावत
nn|office;tehsil office;tahsil office|कार्यालय;कार्यालयास;कार्यालयाला;तहसील कार्यालयास;तहसील कार्यालय
nn|applicant;candidate;student|अर्जदार;विद्यार्थी
nn|officer;competent authority|अधिकारी;सक्षम अधिकारी
nn|2025-26 financial year|2025-26 आर्थिक वर्ष
a|full;whole;complete;entire|पूर्ण;संपूर्ण;अखंड
a|clear;readable;legible;clearer|स्पष्ट;वाचता येईल अशी;सुवाच्य
a|correct;proper;valid;right|योग्य;बरोबर;अचूक
a|new;fresh|नवीन;नवा;नवी
a|latest;recent|अलीकडील;ताजा;ताजी;ताजे
a|old|जुना/जुनी/जुने
a|original|मूळ;ओरिजिनल
a|other;another;different|दुसरा/दुसरी/दुसरे;वेगळा/वेगळी/वेगळे
a|same|तोच/तीच/तेच;त्याच
a|wrong;incorrect|चुकीचा/चुकीची/चुकीचे
a|all|सर्व;सगळी;सगळे
a|this year’s;this year;current year|या वर्षाचा/या वर्षाची/या वर्षाचे;चालू वर्षाचा/चालू वर्षाची/चालू वर्षाचे
a|this financial year’s;current financial year;this financial year|चालू आर्थिक वर्षाचा/चालू आर्थिक वर्षाची/चालू आर्थिक वर्षाचे
a|last year’s;last year;previous year|मागील वर्षाचा/मागील वर्षाची/मागील वर्षाचे;गेल्या वर्षाचा/गेल्या वर्षाची/गेल्या वर्षाचे
a|passport size|पासपोर्ट आकाराचा;पासपोर्ट साईज
a|attested;certified|साक्षांकित
a|self-attested;self attested|स्वयंसाक्षांकित
a|father’s;fathers|वडिलांचा/वडिलांची/वडिलांचे
a|parent’s;parents;guardian’s|पालकांचा/पालकांची/पालकांचे
a|applicant’s;applicants|अर्जदाराचा/अर्जदाराची/अर्जदाराचे
a|Talathi’s|तलाठ्यांचा/तलाठ्यांची/तलाठ्यांचे;तलाठ्याचा/तलाठ्याची/तलाठ्याचे
p|is not clear;not clear;unclear;blurred;blurry;is blurred;faint;not clearly visible|स्पष्ट नाही;अस्पष्ट;अस्पष्ट आहे;धूसर;स्पष्ट दिसत नाही;नीट दिसत नाही
p|cannot be read;not readable;unreadable;illegible;not legible;can not be read|वाचता येत नाही;वाचता येत नाहीत;वाचनीय नाही
p|cannot be seen;not visible;is not visible;not shown;not seen|दिसत नाही;दिसत नाहीत
p|is cut off;cut off;cut;cropped;is cut|कापलेला आहे/कापलेली आहे/कापलेले आहे;कापला आहे;कापली आहे;कापले आहे;कापला गेला आहे;कापली गेली आहे;कापले गेले आहे
a|half|अर्धा/अर्धी/अर्धे
p|is incomplete;incomplete;partial;half visible|अपूर्ण आहे;अपूर्ण;अपूर्ण आहेत;अर्धवट;अर्धवट आहे;अर्धवट दिसते
p|is not attached;not attached;not uploaded;not uploded;not submitted;not enclosed;not provided;not given;not found;did not submit;not added|जोडलेला नाही/जोडलेली नाही/जोडलेले नाही;जोडला नाही;जोडली नाही;जोडले नाही;जोडलेली नाहीत;अपलोड केलेला नाही;अपलोड केलेली नाही;अपलोड केलेले नाही;अपलोड केले नाही;सादर केलेला नाही;सादर केलेली नाही;सादर केलेले नाही;सादर केले नाही;आढळले नाही;आढळला नाही;दिलेले नाही
p|is missing;missing;not present;absent;not there;not mentioned|नाही;नाहीत;कमी आहे;नमूद नाही
p|does not match;do not match;not matching;not match;mismatch;does not tally;differs|जुळत नाही;जुळत नाहीत;मेळ बसत नाही
p|is different;are different;different|वेगळा आहे/वेगळी आहे/वेगळे आहे;वेगळे;वेगळी आहेत;भिन्न आहे
p|is wrong;wrong;incorrect;is incorrect;not correct;is not correct;is not right|चुकीचा आहे/चुकीची आहे/चुकीचे आहे;चुकला आहे;चुकली आहे;चुकले आहे;बरोबर नाही
p|is old;outdated;is outdated|जुना आहे/जुनी आहे/जुने आहे;कालबाह्य;कालबाह्य आहे
p|is from last year;of last year;of previous year;is of last year|मागील वर्षाचा आहे/मागील वर्षाची आहे/मागील वर्षाचे आहे;गेल्या वर्षाचा आहे/गेल्या वर्षाची आहे/गेल्या वर्षाचे आहे
p|has expired;expired;is expired;validity over;is over|वैध राहिलेला नाही/वैध राहिलेली नाही/वैध राहिलेले नाही;मुदत संपलेला आहे/मुदत संपलेली आहे/मुदत संपलेले आहे;संपली आहे;संपला आहे;संपले आहे;मुदत संपली आहे
p|is not signed;not signed;unsigned;without signature|सही केलेला नाही/सही केलेली नाही/सही केलेले नाही;वर सही नाही;सही केलेली नाही;सही केलेले नाही
p|is not accepted;not accepted;not acceptable;rejected;is not acceptable|मान्य नाही;स्वीकारले जाणार नाही;ग्राह्य नाही;नामंजूर;नामंजूर आहे;नाकारला आहे
p|is invalid;invalid;not valid;is not valid|वैध नाही;अवैध;अवैध आहे;अमान्य;अमान्य आहे
p|is insufficient;insufficient;not sufficient;inadequate;is not sufficient|पुरेसा नाही/पुरेशी नाही/पुरेसे नाही;अपुरा आहे/अपुरी आहे/अपुरे आहे;अपुरा;अपुरी;अपुरे
p|is not proper;not proper;improper;is improper|योग्य नाही;व्यवस्थित नाही
p|is needed;required;needed;is required;are required;necessary|आवश्यक आहे;आवश्यक;हवा/हवी/हवे;हवा आहे;हवी आहे;हवे आहे;गरजेचे आहे
p|is pending;pending;awaited;not received;not completed|प्रलंबित आहे;प्रलंबित;बाकी आहे;बाकी;आलेला नाही;आला नाही;मिळाला नाही
p|is not certified;not attested;not certified;is not attested|साक्षांकित नाही;प्रमाणित नाही
p|is not translated;not translated|भाषांतरित नाही
p|is not in the prescribed format;not in prescribed format;not in proper format;not in format;is not in proper format|विहित नमुन्यात नाही;योग्य नमुन्यात नाही
p|needs correction;needs to be corrected|दुरुस्त करणे आवश्यक आहे
p|is blank;blank|कोरा आहे/कोरी आहे/कोरे आहे;कोरे;कोरी;रिकामे आहे;रिकामी आहे
p|was found;found|आढळला/आढळली/आढळले;आढळून आला;आढळून आली;आढळून आले
p|is in someone else’s name;in the name of another person;belongs to someone else;is in the name of another person|दुसऱ्याच्या नावावर आहे;दुसऱ्या व्यक्तीच्या नावावर आहे;दुसऱ्या व्यक्तीचे आहे
p|is not in the applicant’s name;not in applicant name;not in the name of applicant;not in the name of student|अर्जदाराच्या नावावर नाही;विद्यार्थ्याच्या नावावर नाही
p|is in another language;in other language|दुसऱ्या भाषेत आहे;इतर भाषेत आहे
v|send|पाठवा;पाठवावा;पाठवावी;पाठवावे;द्या;पाठवून द्या
v|upload|अपलोड करा;अपलोड करावे;अपलोड करावी;अपलोड करावा
v|attach;enclose;add|जोडा;जोडावा;जोडावी;जोडावे;लावा
v|submit;provide|सादर करा;सादर करावे;सादर करावी;सादर करावा
v|correct;rectify|दुरुस्त करा;दुरुस्त करावे;दुरुस्त करावी;सुधारा
v|change|बदला;बदलावे
v|check;verify|तपासा;तपासून पाहा
v|show|दाखवा
v|bring|आणा;घेऊन या;सोबत आणा
v|write|लिहा;नमूद करा
v|self-attest|स्वयंसाक्षांकित करा
v|sign|सही करा;स्वाक्षरी करा
v|correct the errors in;remove the errors in|त्रुटी दूर करा;त्रुटी पूर्ण करा
v|contact|संपर्क साधा;संपर्क करा
v|visit;come to|भेट द्या;या`

export const WORDS: Word[] = LIST.trim().split('\n').map(l => {
  const [k, en, mr] = l.split('|')
  return { kind: k[0] as Kind, g: k[1] as Word['g'], en: en.split(';'), mr: mr.split(';') }
})
/** Words that carry no meaning of their own in a remark. */
export const SKIP = { en: ['the', 'a', 'an', 'is', 'are', 'was', 'has', 'been', 'please', 'kindly', 'your', 'you', 'to', 'it', 'be', 'should'], mr: ['आहे', 'आहेत', 'कृपया', 'ते', 'हे', 'ही', 'हा', 'तो', 'ती', 'यांची', 'यांचा', 'यांचे', 'च'] }
export const JOIN: [string, string][] = [['and', 'आणि'], ['and', 'व'], ['or', 'किंवा'], ['but', 'पण'], ['with', 'सह'], ['again', 'पुन्हा']]
