/**
 * Names without a title are hard to tell from other words, so this leans towards removing too much. It cannot find
 * every name, which is why the screens say "no obvious personal details" and never that there are none.
 */
const KNOWN = new Set(`a an the of in on at to for from by with and or not no is are was be been it this that your you my please kindly sir madam also only same new old again as per all any
  income proof address identity id age self declaration form entry entries application applicant document documents documentation attachment attachments file files page pages copy copies scan scanned photo photocopy xerox original originals
  certificate certificates insufficient sufficient invalid valid unreadable readable unclear clear blurred blurry blur cut off cropped missing attach attached upload uploaded reupload submit submitted send resend sent give provide produce bring visit office required require need needed needs
  correct correction corrected incorrect wrong mismatch match matching matches name names surname first last middle father fathers mother mothers husband husbands wife parent parents guardian employer date dated year years month months financial latest current recent previous expired expiry issue issued
  signature sign signed unsigned stamp seal stamped attested attest attestation notarised translation translated marathi english hindi amount amounts figure figures salary slip slips pay payslip bank passbook statement statements book tax return returns itr pan card cards ration voter aadhaar aadhar aadhar adhar driving licence license passport electricity light bill bills rent receipt agreement
  form16 talathi tahsildar tehsildar tahsil tehsil naib nayab awwal karkun clerk circle officer inspector revenue department government govt state central maharashtra india district taluka village town city gram panchayat municipal corporation council seva kendra setu csc aaple sarkar mahadbt mahaonline
  report enquiry inquiry local verification verify verified details detail information incomplete complete full bottom top edge side front back both one two three rejected reject returned return resubmit apply applied approved pending affidavit stamp paper land record extract satbara agriculture agricultural farmer business shop labour labourer worker
  school college leaving birth bonafide domicile caste nationality residence residential scholarship student number no code unreadable illegible visible seen find found check checked see refer contact call phone mobile proofs proper properly format size mb kb pdf jpg image which what where when who how there here then than more less other another different extra additional separate each every
  mr mrs ms dr shri smt kumari late has have had does do did done should must can cannot could will would may if so but because since till until before after above below under over between within without
  january february march april may june july august september october november december monday tuesday wednesday thursday friday saturday sunday sbi hdfc icici lic epf gst msme mseb mahavitaran bharat union canara baroda punjab national axis kotak co operative cooperative post`.split(/\s+/))
const SURNAMES = 'patil|jadhav|shinde|pawar|deshmukh|kulkarni|joshi|chavan|gaikwad|kamble|bhosale|salunkhe|sawant|wankhede|deshpande|shaikh|sheikh|pathan|khan|sharma|gupta|yadav'
const SURNAMES_MR = 'पाटील|पाटिल|जाधव|शिंदे|पवार|देशमुख|कुलकर्णी|जोशी|चव्हाण|गायकवाड|कांबळे|भोसले|साळुंखे|सावंत|वानखेडे|वानखडे|देशपांडे|शेख|पठाण|शर्मा|गुप्ता|यादव'
/** Words that come before "यांचा" without being a name. */
const PEOPLE_MR = /^(?:अर्जदार\S*|वडील\S*|वडिल\S*|आई\S*|पती\S*|पत्नी\S*|पालक\S*|तलाठी|तहसीलदार|अधिकारी|कुटुंब\S*|मालक\S*|आणि|व|किंवा|हे|हा|ही|तसेच|यांचा|यांचे|यांची|\[removed\]|.*(?:चा|चे|ची|च्या))$/u

const known = (w: string) => KNOWN.has(w.toLowerCase().replace(/['’]s?$/, '').replace(/[^a-z0-9]/g, ''))
const OUT = '[removed]'

export function removeNames(text: string): string {
  return text
    // Two or more capitalised words together that no remark about a document uses.
    .replace(/(?<![\p{L}\p{M}[])[A-Z][\p{L}'’]+(?:[ \t]+[A-Z][\p{L}'’]*\.?){1,3}/gu, run => {
      const w = run.split(/[ \t]+/), out: string[] = []
      for (let i = 0; i < w.length;) {
        let j = i
        while (j < w.length && !known(w[j])) j++
        if (j - i >= 2) out.push(OUT); else if (j > i) out.push(w[i])
        if (j < w.length) out.push(w[j])
        i = j + 1
      }
      return out.join(' ')
    })
    // A first name and a surname that is also a word: "Asha More, income proof insufficient."
    .replace(/^\s*([A-Z][a-z]{2,})\s+[A-Z][a-z]+(?=\s*[,:])/, (all, w: string) => known(w) ? all : OUT)
    // One name at the start, set off with a comma: "Priya, income proof insufficient."
    .replace(/^\s*([A-Z][a-z]{2,})(?=\s*[,:])/, (all, w: string) => known(w) ? all : OUT)
    // "proof of Ramesh", "Ramesh's proof", "name is Ramesh"
    .replace(/\b((?:proof|slip|card|certificate|document|copy|name)\s+(?:of|is|as)\s+)([A-Z][a-z]{2,})\b/g, (all, before: string, w: string) => known(w) ? all : before + OUT)
    .replace(/\b([A-Z][a-z]{2,})(?=['’]s\b)/g, w => known(w) ? w : OUT)
    .replace(new RegExp(String.raw`\b(?:([a-z]+)\s+)?(?:${SURNAMES})\b`, 'gi'), (_, before?: string) => before && known(before) ? `${before} ${OUT}` : OUT)
    .replace(new RegExp(String.raw`(?:([\p{L}\p{M}]+)\s+)?(?<![\p{L}\p{M}])(?:${SURNAMES_MR})[\p{L}\p{M}]*`, 'gu'), (_, before?: string) => before && PEOPLE_MR.test(before) ? `${before} ${OUT}` : OUT)
    .replace(/((?:[\p{L}\p{M}]+\s+){1,2})(?=(?:यांचा|यांचे|यांची|यांच्या|यांनी|यांना)(?![\p{L}\p{M}]))/gu, (all, names: string) => {
      const w = names.trim().split(/\s+/)
      return w.some(x => PEOPLE_MR.test(x)) ? all : `${OUT} `
    })
    .replace(/(?:\[removed\][ ,]*){2,}/g, m => OUT + (/ $/.test(m) ? ' ' : ''))
}
