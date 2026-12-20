import { ErrorMessage, Field } from 'formik';

// Census of India 2011 C-16 language groups, plus regional catalogue choices.
const languages = `Adi, Anal, Angami, Ao, Arabic, Assamese, Awadhi, Balti, Bengali, Bhili,
Bhojpuri, Bhotia, Bhumij, Bishnupuriya, Bodo, Braj, Bundeli, Chakhesang, Chang, Chhattisgarhi,
Chinese, Chokri, Deori, Dimasa, Dogri, English, Gadaba, Gangte, Garhwali, Garo,
Gondi, Gujarati, Halabi, Halam, Haryanvi, Hindi, Hmar, Ho, Indian Sign Language, Jatapu,
Juang, Kabui, Kannada, Karbi, Kashmiri, Khandeshi, Kharia, Khasi, Khezha, Khiemnungan,
Khond, Kinnauri, Kisan, Koch, Koda, Kodagu, Kolami, Kom, Konda, Konkani,
Konyak, Korku, Korwa, Koya, Kui, Kuki, Kumaoni, Kurukh, Ladakhi, Lahauli,
Lahnda, Lakher, Lalung, Lepcha, Liangmei, Limbu, Lotha, Magahi, Maithili, Malayalam,
Malto, Manipuri, Mao, Maram, Marathi, Maring, Marwari, Mishing, Mishmi, Mizo,
Mogh, Monpa, Munda, Mundari, Nepali, Nicobarese, Nocte, Nyishi, Odia, Paite,
Parji, Pashto, Pawi, Phom, Pochury, Punjabi, Rabha, Rai, Rajasthani, Rengma,
Sangtam, Sanskrit, Santali, Savara, Sema, Sherpa, Shina, Sindhi, Tamang, Tamil,
Tangkhul, Tangsa, Telugu, Thado, Tibetan, Tripuri, Tulu, Urdu, Vaiphei, Wancho,
Yimchungre, Zeliang, Zemi, Zou`.split(/,\s*/);

// Keep previously stored codes and allow regional names beyond the suggestions.
export function LanguageField() {
  return <div>
    <label htmlFor="series-language" className="block text-sm font-semibold">Language</label>
    <Field id="series-language" name="language" list="series-languages" className="control mt-2"
      placeholder="Choose or type a language" autoComplete="off" maxLength={40} />
    <datalist id="series-languages">
      {languages.map(language => <option key={language} value={language} />)}
    </datalist>
    <ErrorMessage name="language" component="span" className="mt-1 block text-sm" />
  </div>;
}
