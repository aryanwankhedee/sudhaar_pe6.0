import type { ActionId, L } from '../engine/types'

/** Everything the remark reader can say. It picks one of these, and nothing else. */
export const PROBLEM_IDS = ['unreadable', 'cut_off', 'missing', 'date', 'name', 'person', 'signature', 'type', 'attest', 'translate', 'format', 'amount', 'enquiry', 'visit', 'photo', 'vague'] as const
export type ProblemId = typeof PROBLEM_IDS[number]

/** Something the applicant can check for themselves. If they find it, `found` is added to their question. */
export interface Step { look: L; found: L }
export interface Problem {
  /** Finishes the sentence "This remark is about …". */
  about: L
  missing: L
  question: L
  /** Checks on the applicant's own papers. They never name a new document, a cost or a deadline. */
  steps: Step[]
  /** The question stays about this even when the officer also names a document. */
  first?: true
}
const l = (en: string, mr: string): L => ({ en, mr })
const step = (en: string, mr: string, foundEn: string, foundMr: string): Step => ({ look: l(en, mr), found: l(foundEn, foundMr) })

const CLEARER = step('Open the copy you sent and zoom in on the small print. Can you read all of it?', 'पाठवलेली प्रत उघडा आणि बारीक अक्षरे मोठी करून पाहा. सर्व वाचता येते का?', 'I see that parts of my copy are hard to read.', 'माझ्या प्रतीचा काही भाग वाचता येत नाही असे दिसते.')
const CORNERS = step('Look for all four corners of the paper in the copy you sent.', 'पाठवलेल्या प्रतीत कागदाचे चारही कोपरे दिसतात का ते पाहा.', 'I see that part of the page is outside my copy.', 'पानाचा काही भाग माझ्या प्रतीत आलेला नाही असे दिसते.')
const RIGHT = step('Check that you attached the paper you meant to, in the right place.', 'हवे तेच कागदपत्र योग्य जागी जोडले आहे का ते तपासा.', 'I may have attached the wrong paper here.', 'मी इथे चुकीचे कागदपत्र जोडले असावे.')
const PAGES = step('If the document has more than one page, check that you sent every page.', 'कागदपत्राची अनेक पाने असतील तर सर्व पाने पाठवली आहेत का ते पाहा.', 'I sent only some of the pages.', 'मी काहीच पाने पाठवली आहेत.')

export const PROBLEMS: Record<ProblemId, Problem> = {
  unreadable: {
    about: l('a copy that cannot be read', 'वाचता न येणाऱ्या प्रतीबद्दल'),
    missing: l('The officer seems to say the copy cannot be read. The remark does not say if a clearer copy of the same document is enough.', 'प्रत वाचता येत नाही असे अधिकाऱ्याचे म्हणणे दिसते. त्याच कागदपत्राची स्पष्ट प्रत पुरेशी आहे का हे सांगितलेले नाही.'),
    question: l('Can I send a clearer copy of this proof, or do you need a different document? If so, which one?', 'याच कागदपत्राची स्पष्ट प्रत चालेल का? वेगळे कागदपत्र हवे असल्यास कोणते ते सांगा.'),
    steps: [CLEARER, CORNERS, PAGES],
  },
  cut_off: {
    about: l('a page that is not fully shown', 'पूर्ण न दिसणाऱ्या पानाबद्दल'),
    missing: l('The officer seems to say part of the page is not shown. The remark does not say which part.', 'पानाचा काही भाग दिसत नाही असे अधिकाऱ्याचे म्हणणे दिसते. कोणता भाग ते सांगितलेले नाही.'),
    question: l('Which part of the page is not shown, and can I send the same document again with the full page?', 'पानाचा कोणता भाग दिसत नाही आणि तेच कागदपत्र पूर्ण पानासह पुन्हा पाठवू का?'),
    steps: [CORNERS, PAGES, CLEARER],
  },
  missing: {
    about: l('something that is not attached', 'न जोडलेल्या गोष्टीबद्दल'),
    missing: l('The officer says something is missing or has to be attached. The remark does not name it.', 'काहीतरी कमी आहे किंवा जोडायचे आहे असे अधिकाऱ्याने म्हटले आहे. ते काय आहे हे सांगितलेले नाही.'),
    question: l('Which document is missing? Please give its exact name.', 'कोणते कागदपत्र कमी आहे? कृपया त्याचे नेमके नाव सांगा.'),
    steps: [
      step('Open your application and look at the list of attachments. Is the file there?', 'अर्ज उघडा आणि जोडलेल्या फाइलची यादी पाहा. फाइल तिथे आहे का?', 'I can see a file attached in this place.', 'या ठिकाणी फाइल जोडलेली दिसत आहे.'),
      step('Open the file. Does it show the paper, or is it blank or broken?', 'फाइल उघडा. कागद दिसतो का, की फाइल कोरी किंवा खराब आहे?', 'The file I attached does not open properly.', 'मी जोडलेली फाइल नीट उघडत नाही.'), PAGES],
  },
  date: {
    about: l('a date on the document', 'कागदपत्रावरील दिनांकाबद्दल'), first: true,
    missing: l('The remark is about a date or period. It does not say which one is wrong, or what it should be.', 'शेरा दिनांक किंवा कालावधीबद्दल आहे. कोणता चुकला आहे आणि कोणता हवा हे सांगितलेले नाही.'),
    question: l('Which date or financial year is the problem, and what period should the document cover?', 'कोणता दिनांक किंवा आर्थिक वर्ष चुकले आहे आणि कागदपत्र कोणत्या कालावधीचे हवे?'),
    steps: [
      step('Find the date of issue on your document. Is it from an earlier year?', 'कागदपत्र कधी दिले ते त्यावर पाहा. ते आधीच्या वर्षाचे आहे का?', 'My document was issued in an earlier year.', 'माझे कागदपत्र आधीच्या वर्षात दिलेले आहे.'),
      step('Look for a “valid until” date. Has it passed?', '“वैधता” लिहिली आहे का ते पाहा. ती संपली आहे का?', 'The validity printed on my document has ended.', 'माझ्या कागदपत्रावरील वैधता संपली आहे.'),
      step('Check which months or year the income on it covers.', 'त्यावरील उत्पन्न कोणत्या महिन्यांचे किंवा वर्षाचे आहे ते पाहा.', 'My document covers only part of a year.', 'माझे कागदपत्र वर्षाच्या काही भागाचेच आहे.')],
  },
  name: {
    about: l('a name that does not match', 'न जुळणाऱ्या नावाबद्दल'), first: true,
    missing: l('The remark is about a name. It does not say which document or entry has the wrong one.', 'शेरा नावाबद्दल आहे. कोणत्या कागदपत्रात किंवा नोंदीत नाव चुकले आहे ते सांगितलेले नाही.'),
    question: l('Where does the name not match, and what should I send to correct it?', 'नाव नेमके कुठे जुळत नाही आणि ते दुरुस्त करण्यासाठी काय पाठवू?'),
    steps: [
      step('Put your form and your document side by side. Compare the name letter by letter.', 'अर्ज आणि कागदपत्र शेजारी ठेवा. नाव अक्षरानुसार तुलना करा.', 'The spelling on my form and on my document is different.', 'अर्जातील आणि कागदपत्रातील नावाचे स्पेलिंग वेगळे आहे.'),
      step('Compare the order: first name, father’s or husband’s name, surname.', 'क्रम पाहा: स्वतःचे नाव, वडिलांचे किंवा पतीचे नाव, आडनाव.', 'The parts of the name are in a different order.', 'नावाचा क्रम वेगळा आहे.'),
      step('Did your name change, for example after marriage?', 'नाव बदलले आहे का, उदा. लग्नानंतर?', 'My name changed, and the document has my earlier name.', 'माझे नाव बदलले आहे आणि कागदपत्रावर आधीचे नाव आहे.')],
  },
  person: {
    about: l('whose name the document is in', 'कागदपत्र कोणाच्या नावावर आहे याबद्दल'), first: true,
    missing: l('The remark is about whose name the document is in. It does not say whose name it should be.', 'कागदपत्र कोणाच्या नावावर आहे याबद्दल शेरा आहे. ते कोणाच्या नावावर हवे हे सांगितलेले नाही.'),
    question: l('Whose name should this document be in, and will the same kind of document do?', 'हे कागदपत्र कोणाच्या नावावर हवे आणि याच प्रकारचे कागदपत्र चालेल का?'),
    steps: [
      step('Read the name on the document. Is it yours, a parent’s or someone else’s?', 'कागदपत्रावरील नाव वाचा. ते तुमचे, पालकांचे की दुसऱ्या कोणाचे आहे?', 'The document is in the name of a family member.', 'कागदपत्र कुटुंबातील व्यक्तीच्या नावावर आहे.'),
      step('Check whose income you entered in the form.', 'अर्जात कोणाचे उत्पन्न लिहिले आहे ते पाहा.', 'The income in my form belongs to a different family member.', 'अर्जातील उत्पन्न कुटुंबातील दुसऱ्या व्यक्तीचे आहे.'), RIGHT],
  },
  signature: {
    about: l('a signature or stamp', 'सही किंवा शिक्क्याबद्दल'), first: true,
    missing: l('The remark is about a signature or stamp. It does not say on which paper, or whose.', 'शेरा सही किंवा शिक्क्याबद्दल आहे. कोणत्या कागदावर आणि कोणाची सही हवी ते सांगितलेले नाही.'),
    question: l('Which paper needs the signature or stamp, and who should sign it?', 'कोणत्या कागदावर सही किंवा शिक्का हवा आहे आणि तो कोणाचा असावा?'),
    steps: [
      step('Look at your self-declaration. Did you sign it?', 'तुमचे स्वघोषणापत्र पाहा. त्यावर सही केली आहे का?', 'My self-declaration has no signature.', 'माझ्या स्वघोषणापत्रावर सही नाही.'),
      step('Look for a signature and a round stamp on the other paper you attached.', 'जोडलेल्या दुसऱ्या कागदावर सही आणि गोल शिक्का आहे का ते पाहा.', 'The paper I attached has no signature or stamp.', 'मी जोडलेल्या कागदावर सही किंवा शिक्का नाही.'),
      step('If it is signed, is the signature clear in the copy you sent?', 'सही असेल तर पाठवलेल्या प्रतीत ती स्पष्ट दिसते का?', 'The paper is signed, but the signature is faint in my copy.', 'कागदावर सही आहे, पण माझ्या प्रतीत ती फिकट दिसते.')],
  },
  type: {
    about: l('a document that was not accepted', 'मान्य न झालेल्या कागदपत्राबद्दल'),
    missing: l('The officer does not accept the document. The remark does not say if the reason is its type, its date or the copy.', 'अधिकाऱ्याने कागदपत्र मान्य केलेले नाही. कारण त्याचा प्रकार, दिनांक की प्रत हे सांगितलेले नाही.'),
    question: l('Why is this document not accepted: is it the type of document, its date or the copy I sent?', 'हे कागदपत्र मान्य का नाही: कागदपत्राचा प्रकार, त्यावरील दिनांक की मी पाठवलेली प्रत?'),
    steps: [RIGHT, step('Find the date of issue on the document. Is it from an earlier year?', 'कागदपत्र कधी दिले ते त्यावर पाहा. ते आधीच्या वर्षाचे आहे का?', 'My document was issued in an earlier year.', 'माझे कागदपत्र आधीच्या वर्षात दिलेले आहे.'), CLEARER],
  },
  attest: {
    about: l('a copy that has to be attested', 'साक्षांकित प्रतीबद्दल'), first: true,
    missing: l('The remark asks for the copy to be attested. It does not say by whom.', 'प्रत साक्षांकित हवी असे शेऱ्यात आहे. ती कोणी करायची हे सांगितलेले नाही.'),
    question: l('Who should attest this copy, and can I do it myself?', 'ही प्रत कोणी साक्षांकित करायची आहे आणि मी स्वतः करू शकतो का?'),
    steps: [step('Look for the words “true copy” and a signature on the copy you sent.', 'पाठवलेल्या प्रतीवर “सत्यप्रत” असे शब्द आणि सही आहे का ते पाहा.', 'My copy has no “true copy” note on it.', 'माझ्या प्रतीवर “सत्यप्रत” असे लिहिलेले नाही.'),
      step('Did you send a photo of the original, or of a photocopy?', 'मूळ कागदाचा फोटो पाठवला आहे की झेरॉक्सचा?', 'I sent a photo of a photocopy.', 'मी झेरॉक्सचा फोटो पाठवला आहे.')],
  },
  translate: {
    about: l('a translation', 'भाषांतराबद्दल'), first: true,
    missing: l('The remark is about a translation. It does not say which paper, or into which language.', 'शेरा भाषांतराबद्दल आहे. कोणत्या कागदाचे आणि कोणत्या भाषेत ते सांगितलेले नाही.'),
    question: l('Which paper needs a translation, and into which language?', 'कोणत्या कागदाचे भाषांतर हवे आहे आणि कोणत्या भाषेत?'),
    steps: [step('Check which language each paper you attached is in.', 'जोडलेले प्रत्येक कागदपत्र कोणत्या भाषेत आहे ते पाहा.', 'One of my papers is in another language.', 'माझे एक कागदपत्र दुसऱ्या भाषेत आहे.'), RIGHT],
  },
  format: {
    about: l('the format of the paper', 'कागदपत्राच्या नमुन्याबद्दल'),
    missing: l('The remark is about the format. It does not say which format is accepted.', 'शेरा नमुन्याबद्दल आहे. कोणता नमुना चालेल हे सांगितलेले नाही.'),
    question: l('Which format is accepted, and where can I get it?', 'कोणता नमुना चालेल आणि तो कुठे मिळेल?'),
    steps: [step('Is your paper handwritten, typed or printed from a portal?', 'तुमचे कागदपत्र हाताने लिहिलेले, टाइप केलेले की पोर्टलवरून काढलेले आहे?', 'My paper is handwritten.', 'माझे कागदपत्र हाताने लिहिलेले आहे.'), PAGES, RIGHT],
  },
  amount: {
    about: l('figures that do not match', 'न जुळणाऱ्या रकमेबद्दल'), first: true,
    missing: l('The officer found a difference. The remark does not say which entry and which document disagree.', 'अधिकाऱ्याला फरक आढळला आहे. कोणती नोंद आणि कोणते कागदपत्र जुळत नाही ते सांगितलेले नाही.'),
    question: l('Which entry does not match, and which document should it agree with?', 'कोणती नोंद जुळत नाही आणि ती कोणत्या कागदपत्राप्रमाणे असायला हवी?'),
    steps: [
      step('Compare the yearly income in your form with the figures on your proof.', 'अर्जातील वार्षिक उत्पन्न आणि पुराव्यावरील आकडे यांची तुलना करा.', 'The income in my form and on my proof is different.', 'अर्जातील आणि पुराव्यातील उत्पन्न वेगळे आहे.'),
      step('Did you enter one month’s income where a year’s was asked, or the other way round?', 'वार्षिक उत्पन्नाच्या जागी एका महिन्याचे लिहिले आहे का, किंवा उलट?', 'I may have entered monthly income in place of yearly income.', 'मी वार्षिक उत्पन्नाच्या जागी महिन्याचे उत्पन्न लिहिले असावे.'),
      step('Does your form include everyone in the family who earns?', 'कुटुंबातील कमावणाऱ्या सर्वांचे उत्पन्न अर्जात आहे का?', 'My form shows only one person’s income.', 'माझ्या अर्जात एकाच व्यक्तीचे उत्पन्न आहे.')],
  },
  enquiry: {
    about: l('a local report or enquiry', 'स्थानिक अहवाल किंवा चौकशीबद्दल'), first: true,
    missing: l('The officer mentions a local report or enquiry. The remark does not say who has to arrange it.', 'अधिकाऱ्याने स्थानिक अहवाल किंवा चौकशीचा उल्लेख केला आहे. ते कोणी करायचे हे शेऱ्यात सांगितलेले नाही.'),
    question: l('Do I need to get this report myself and attach it, or will your office arrange it?', 'हा अहवाल मी स्वतः आणून जोडायचा आहे की तुमचे कार्यालय तो मागवेल?'),
    steps: [step('Do you already have this report? Look through the papers you were given.', 'हा अहवाल तुमच्याकडे आधीपासून आहे का? मिळालेली कागदपत्रे पाहा.', 'I already have this report and can attach it.', 'हा अहवाल माझ्याकडे आहे आणि मी जोडू शकतो.'),
      step('Has anyone from the office already visited or called you about it?', 'याबद्दल कार्यालयातून कोणी आले होते किंवा फोन केला होता का?', 'Someone has already contacted me for this enquiry.', 'या चौकशीसाठी माझ्याशी आधीच संपर्क झाला आहे.')],
  },
  visit: {
    about: l('an office visit or original papers', 'कार्यालयातील भेट किंवा मूळ कागदपत्रांबद्दल'), first: true,
    missing: l('The officer mentions an office visit or original papers. The remark does not say what to bring, or whether this can be done online.', 'अधिकाऱ्याने कार्यालयात येण्याचा किंवा मूळ कागदपत्रांचा उल्लेख केला आहे. काय आणायचे किंवा हे ऑनलाइन होईल का ते सांगितलेले नाही.'),
    question: l('Can I send this online instead of visiting? If I must come, what should I bring?', 'कार्यालयात न येता हे ऑनलाइन पाठवता येईल का? यावेच लागले तर सोबत काय आणू?'),
    steps: [step('Did you photograph the original paper, or a photocopy of it?', 'मूळ कागदाचा फोटो काढला आहे की झेरॉक्सचा?', 'I sent a photo of a photocopy. I can photograph the original.', 'मी झेरॉक्सचा फोटो पाठवला आहे. मूळ कागदाचा फोटो काढू शकतो.'),
      step('Is it hard for you to travel to the office?', 'कार्यालयात जाणे तुमच्यासाठी कठीण आहे का?', 'It is hard for me to travel to the office.', 'कार्यालयात येणे माझ्यासाठी कठीण आहे.')],
  },
  photo: {
    about: l('the applicant’s photo', 'अर्जदाराच्या फोटोबद्दल'),
    missing: l('The remark is about the photo. It does not say what is wrong with it.', 'शेरा फोटोबद्दल आहे. त्यात काय चूक आहे हे सांगितलेले नाही.'),
    question: l('What is wrong with the photo: is it unclear, missing or not recent?', 'फोटोत काय चूक आहे: अस्पष्ट आहे, जोडलेला नाही की जुना आहे?'),
    steps: [step('Is your face clear, looking at the camera, with nothing covering it?', 'चेहरा स्पष्ट, कॅमेऱ्याकडे पाहणारा आणि न झाकलेला आहे का?', 'My face is not clear in the photo.', 'फोटोत माझा चेहरा स्पष्ट दिसत नाही.'),
      step('Is it an old photo?', 'फोटो जुना आहे का?', 'The photo is an old one.', 'फोटो जुना आहे.')],
  },
  vague: {
    about: l('something it does not explain', 'स्पष्ट न केलेल्या गोष्टीबद्दल'),
    missing: l('The remark does not give one clear correction.', 'या शेऱ्यातून एक स्पष्ट दुरुस्ती समजत नाही.'),
    question: l('Can I send a clearer copy of this proof, or do you need a different document? If so, which one?', 'याच कागदपत्राची स्पष्ट प्रत चालेल का? वेगळे कागदपत्र हवे असल्यास कोणते ते सांगा.'),
    steps: [CLEARER, RIGHT, step('Find the date on the document. Is it from an earlier year?', 'कागदपत्रावरील दिनांक पाहा. ते आधीच्या वर्षाचे आहे का?', 'My document is from an earlier year.', 'माझे कागदपत्र आधीच्या वर्षाचे आहे.')],
  },
}

const PHOTO = [l('Take out the same paper you sent before. Do not switch to another one.', 'आधी पाठवलेला तोच कागद घ्या. दुसरा वापरू नका.'), l('Lay it flat in daylight and hold the phone straight above it.', 'तो भरपूर उजेडात सपाट ठेवा आणि फोन सरळ वर धरा.')]
/** How to carry out each approved correction. The instruction itself always comes from the rule. */
export const HOW_TO: Partial<Record<ActionId, L[]>> = {
  replace_readable: [...PHOTO, l('Tap on the small print so the camera focuses there, then hold still.', 'बारीक अक्षरांवर टॅप करा म्हणजे कॅमेरा तिथे फोकस करेल आणि फोन स्थिर धरा.'), l('Zoom in on the photo here and check it before you send it.', 'पाठवण्यापूर्वी फोटो इथे मोठा करून तपासा.')],
  replace_full_page: [...PHOTO, l('Move back until all four corners are inside the picture.', 'चारही कोपरे फोटोत येईपर्यंत फोन वर घ्या.'), l('Check each corner here before you send it.', 'पाठवण्यापूर्वी इथे प्रत्येक कोपरा तपासा.')],
  sign_again: [l('Take out the self-declaration you sent before.', 'आधी पाठवलेले स्वघोषणापत्र घ्या.'), l('Read it, then sign it in the place given for your signature.', 'ते वाचा आणि सहीच्या जागी सही करा.'), l('Photograph the whole page and check that your signature is clear.', 'पूर्ण पानाचा फोटो काढा आणि सही स्पष्ट दिसते का ते तपासा.')],
}
