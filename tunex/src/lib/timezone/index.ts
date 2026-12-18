const EXCLUDED_COUNTRIES = new Set(["Pakistan", "Bangladesh"]);

export interface CountryTimezoneEntry {
  country: string;
  countryCode: string;
  timezones: string[];
}

export interface TimezoneOption {
  country: string;
  countryCode: string;
  timezone: string;
  label: string;
  utcOffset: string;
}

const COUNTRY_TIMEZONE_ENTRIES: readonly CountryTimezoneEntry[] = [
  { country: "India", countryCode: "IN", timezones: ["Asia/Kolkata"] },
  { country: "United States", countryCode: "US", timezones: ["America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles", "America/Anchorage", "Pacific/Honolulu", "America/Phoenix", "America/St_Johns", "America/Indiana/Indianapolis", "America/North_Dakota/New_Salem", "America/Boise", "America/Juneau", "America/Louisville", "America/Detroit", "America/Menominee", "America/Metlakatla", "America/Nome", "America/Sitka", "America/Yakutat", "America/Adak"] },
  { country: "Canada", countryCode: "CA", timezones: ["America/Toronto", "America/Vancouver", "America/Edmonton", "America/Winnipeg", "America/Halifax", "America/St_Johns", "America/Regina", "America/Whitehorse", "America/Iqaluit", "America/Inuvik", "America/Montreal", "America/Nipigon", "America/Pangnirtung", "America/Rainy_River", "America/Resolute", "America/Swift_Current", "America/Thunder_Bay"] },
  { country: "Australia", countryCode: "AU", timezones: ["Australia/Sydney", "Australia/Melbourne", "Australia/Brisbane", "Australia/Perth", "Australia/Adelaide", "Australia/Darwin", "Australia/Hobart", "Australia/Lord_Howe"] },
  { country: "Russia", countryCode: "RU", timezones: ["Europe/Moscow", "Europe/Kaliningrad", "Europe/Samara", "Europe/Ulyanovsk", "Europe/Volgograd", "Europe/Saratov", "Europe/Tomsk", "Europe/Novosibirsk", "Europe/Krasnoyarsk", "Europe/Irkutsk", "Europe/Yakutsk", "Europe/Vladivostok", "Europe/Magadan", "Europe/Sakhalin", "Europe/Kamchatka", "Europe/Anadyr", "Europe/Astrakhan", "Asia/Barnaul", "Asia/Chita", "Asia/Khandyga", "Asia/Novokuznetsk", "Asia/Omsk", "Asia/Qostanay", "Asia/Qyzylorda", "Asia/Srednekolymsk", "Asia/Ust-Nera", "Asia/Yekaterinburg"] },
  { country: "Brazil", countryCode: "BR", timezones: ["America/Sao_Paulo", "America/Manaus", "America/Recife", "America/Fortaleza", "America/Bahia", "America/Belem", "America/Rio_Branco", "America/Campo_Grande", "America/Cuiaba", "America/Araguaina", "America/Santarem", "America/Noronha"] },
  { country: "China", countryCode: "CN", timezones: ["Asia/Shanghai", "Asia/Urumqi"] },
  { country: "Japan", countryCode: "JP", timezones: ["Asia/Tokyo"] },
  { country: "South Korea", countryCode: "KR", timezones: ["Asia/Seoul"] },
  { country: "United Arab Emirates", countryCode: "AE", timezones: ["Asia/Dubai"] },
  { country: "Saudi Arabia", countryCode: "SA", timezones: ["Asia/Riyadh"] },
  { country: "Singapore", countryCode: "SG", timezones: ["Asia/Singapore"] },
  { country: "Nepal", countryCode: "NP", timezones: ["Asia/Kathmandu"] },
  { country: "Sri Lanka", countryCode: "LK", timezones: ["Asia/Colombo"] },
  { country: "United Kingdom", countryCode: "GB", timezones: ["Europe/London"] },
  { country: "France", countryCode: "FR", timezones: ["Europe/Paris"] },
  { country: "Germany", countryCode: "DE", timezones: ["Europe/Berlin"] },
  { country: "Italy", countryCode: "IT", timezones: ["Europe/Rome"] },
  { country: "Spain", countryCode: "ES", timezones: ["Europe/Madrid", "Africa/Ceuta"] },
  { country: "Netherlands", countryCode: "NL", timezones: ["Europe/Amsterdam"] },
  { country: "Belgium", countryCode: "BE", timezones: ["Europe/Brussels"] },
  { country: "Switzerland", countryCode: "CH", timezones: ["Europe/Zurich"] },
  { country: "Austria", countryCode: "AT", timezones: ["Europe/Vienna"] },
  { country: "Sweden", countryCode: "SE", timezones: ["Europe/Stockholm"] },
  { country: "Norway", countryCode: "NO", timezones: ["Europe/Oslo"] },
  { country: "Denmark", countryCode: "DK", timezones: ["Europe/Copenhagen"] },
  { country: "Finland", countryCode: "FI", timezones: ["Europe/Helsinki"] },
  { country: "Poland", countryCode: "PL", timezones: ["Europe/Warsaw"] },
  { country: "Ukraine", countryCode: "UA", timezones: ["Europe/Kyiv", "Europe/Uzhgorod", "Europe/Zaporozhye"] },
  { country: "Romania", countryCode: "RO", timezones: ["Europe/Bucharest"] },
  { country: "Czech Republic", countryCode: "CZ", timezones: ["Europe/Prague"] },
  { country: "Portugal", countryCode: "PT", timezones: ["Europe/Lisbon", "Atlantic/Madeira", "Atlantic/Azores"] },
  { country: "Ireland", countryCode: "IE", timezones: ["Europe/Dublin"] },
  { country: "Greece", countryCode: "GR", timezones: ["Europe/Athens"] },
  { country: "Hungary", countryCode: "HU", timezones: ["Europe/Budapest"] },
  { country: "Belarus", countryCode: "BY", timezones: ["Europe/Minsk"] },
  { country: "Serbia", countryCode: "RS", timezones: ["Europe/Belgrade"] },
  { country: "Croatia", countryCode: "HR", timezones: ["Europe/Zagreb"] },
  { country: "Slovenia", countryCode: "SI", timezones: ["Europe/Ljubljana"] },
  { country: "Slovakia", countryCode: "SK", timezones: ["Europe/Bratislava"] },
  { country: "Estonia", countryCode: "EE", timezones: ["Europe/Tallinn"] },
  { country: "Latvia", countryCode: "LV", timezones: ["Europe/Riga"] },
  { country: "Lithuania", countryCode: "LT", timezones: ["Europe/Vilnius"] },
  { country: "Moldova", countryCode: "MD", timezones: ["Europe/Chisinau"] },
  { country: "Bulgaria", countryCode: "BG", timezones: ["Europe/Sofia"] },
  { country: "North Macedonia", countryCode: "MK", timezones: ["Europe/Skopje"] },
  { country: "Albania", countryCode: "AL", timezones: ["Europe/Tirane"] },
  { country: "Montenegro", countryCode: "ME", timezones: ["Europe/Podgorica"] },
  { country: "Bosnia and Herzegovina", countryCode: "BA", timezones: ["Europe/Sarajevo"] },
  { country: "Luxembourg", countryCode: "LU", timezones: ["Europe/Luxembourg"] },
  { country: "Malta", countryCode: "MT", timezones: ["Europe/Malta"] },
  { country: "Cyprus", countryCode: "CY", timezones: ["Asia/Nicosia", "Asia/Famagusta"] },
  { country: "Turkey", countryCode: "TR", timezones: ["Europe/Istanbul"] },
  { country: "Georgia", countryCode: "GE", timezones: ["Asia/Tbilisi"] },
  { country: "Armenia", countryCode: "AM", timezones: ["Asia/Yerevan"] },
  { country: "Azerbaijan", countryCode: "AZ", timezones: ["Asia/Baku"] },
  { country: "Kazakhstan", countryCode: "KZ", timezones: ["Asia/Almaty", "Asia/Qyzylorda", "Asia/Aqtau", "Asia/Atyrau", "Asia/Oral", "Asia/Qostanay"] },
  { country: "Uzbekistan", countryCode: "UZ", timezones: ["Asia/Tashkent"] },
  { country: "Tajikistan", countryCode: "TJ", timezones: ["Asia/Dushanbe"] },
  { country: "Kyrgyzstan", countryCode: "KG", timezones: ["Asia/Bishkek"] },
  { country: "Turkmenistan", countryCode: "TM", timezones: ["Asia/Ashgabat"] },
  { country: "Afghanistan", countryCode: "AF", timezones: ["Asia/Kabul"] },
  { country: "Mongolia", countryCode: "MN", timezones: ["Asia/Ulaanbaatar", "Asia/Hovd", "Asia/Choibalsan"] },
  { country: "Indonesia", countryCode: "ID", timezones: ["Asia/Jakarta", "Asia/Makassar", "Asia/Jayapura", "Asia/Pontianak"] },
  { country: "Thailand", countryCode: "TH", timezones: ["Asia/Bangkok"] },
  { country: "Philippines", countryCode: "PH", timezones: ["Asia/Manila"] },
  { country: "Vietnam", countryCode: "VN", timezones: ["Asia/Ho_Chi_Minh"] },
  { country: "Malaysia", countryCode: "MY", timezones: ["Asia/Kuala_Lumpur", "Asia/Kuching"] },
  { country: "Hong Kong", countryCode: "HK", timezones: ["Asia/Hong_Kong"] },
  { country: "Taiwan", countryCode: "TW", timezones: ["Asia/Taipei"] },
  { country: "Myanmar", countryCode: "MM", timezones: ["Asia/Yangon"] },
  { country: "Israel", countryCode: "IL", timezones: ["Asia/Jerusalem"] },
  { country: "Jordan", countryCode: "JO", timezones: ["Asia/Amman"] },
  { country: "Iraq", countryCode: "IQ", timezones: ["Asia/Baghdad"] },
  { country: "Iran", countryCode: "IR", timezones: ["Asia/Tehran"] },
  { country: "Syria", countryCode: "SY", timezones: ["Asia/Damascus"] },
  { country: "Lebanon", countryCode: "LB", timezones: ["Asia/Beirut"] },
  { country: "Oman", countryCode: "OM", timezones: ["Asia/Muscat"] },
  { country: "Qatar", countryCode: "QA", timezones: ["Asia/Qatar"] },
  { country: "Bahrain", countryCode: "BH", timezones: ["Asia/Bahrain"] },
  { country: "Kuwait", countryCode: "KW", timezones: ["Asia/Kuwait"] },
  { country: "Yemen", countryCode: "YE", timezones: ["Asia/Aden"] },
  { country: "Brunei", countryCode: "BN", timezones: ["Asia/Brunei"] },
  { country: "Timor-Leste", countryCode: "TL", timezones: ["Asia/Dili"] },
  { country: "Cambodia", countryCode: "KH", timezones: ["Asia/Phnom_Penh"] },
  { country: "Laos", countryCode: "LA", timezones: ["Asia/Vientiane"] },
  { country: "Bhutan", countryCode: "BT", timezones: ["Asia/Thimphu"] },
  { country: "Maldives", countryCode: "MV", timezones: ["Asia/Maldives"] },
  { country: "Macau", countryCode: "MO", timezones: ["Asia/Macau"] },
  { country: "North Korea", countryCode: "KP", timezones: ["Asia/Pyongyang"] },
  { country: "Palestine", countryCode: "PS", timezones: ["Asia/Gaza", "Asia/Hebron"] },
  { country: "Egypt", countryCode: "EG", timezones: ["Africa/Cairo"] },
  { country: "South Africa", countryCode: "ZA", timezones: ["Africa/Johannesburg"] },
  { country: "Kenya", countryCode: "KE", timezones: ["Africa/Nairobi"] },
  { country: "Nigeria", countryCode: "NG", timezones: ["Africa/Lagos"] },
  { country: "Morocco", countryCode: "MA", timezones: ["Africa/Casablanca"] },
  { country: "Ghana", countryCode: "GH", timezones: ["Africa/Accra"] },
  { country: "Ethiopia", countryCode: "ET", timezones: ["Africa/Addis_Ababa"] },
  { country: "Algeria", countryCode: "DZ", timezones: ["Africa/Algiers"] },
  { country: "Tanzania", countryCode: "TZ", timezones: ["Africa/Dar_es_Salaam"] },
  { country: "Uganda", countryCode: "UG", timezones: ["Africa/Kampala"] },
  { country: "Sudan", countryCode: "SD", timezones: ["Africa/Khartoum"] },
  { country: "Tunisia", countryCode: "TN", timezones: ["Africa/Tunis"] },
  { country: "Libya", countryCode: "LY", timezones: ["Africa/Tripoli"] },
  { country: "Senegal", countryCode: "SN", timezones: ["Africa/Dakar"] },
  { country: "Cameroon", countryCode: "CM", timezones: ["Africa/Douala"] },
  { country: "Ivory Coast", countryCode: "CI", timezones: ["Africa/Abidjan"] },
  { country: "DR Congo", countryCode: "CD", timezones: ["Africa/Kinshasa", "Africa/Lubumbashi"] },
  { country: "Angola", countryCode: "AO", timezones: ["Africa/Luanda"] },
  { country: "Mozambique", countryCode: "MZ", timezones: ["Africa/Maputo"] },
  { country: "Madagascar", countryCode: "MG", timezones: ["Africa/Antananarivo"] },
  { country: "Mauritius", countryCode: "MU", timezones: ["Indian/Mauritius"] },
  { country: "Seychelles", countryCode: "SC", timezones: ["Indian/Mahe"] },
  { country: "Comoros", countryCode: "KM", timezones: ["Indian/Comoro"] },
  { country: "Namibia", countryCode: "NA", timezones: ["Africa/Windhoek"] },
  { country: "Botswana", countryCode: "BW", timezones: ["Africa/Gaborone"] },
  { country: "Zimbabwe", countryCode: "ZW", timezones: ["Africa/Harare"] },
  { country: "Zambia", countryCode: "ZM", timezones: ["Africa/Lusaka"] },
  { country: "Malawi", countryCode: "MW", timezones: ["Africa/Blantyre"] },
  { country: "Rwanda", countryCode: "RW", timezones: ["Africa/Kigali"] },
  { country: "Burundi", countryCode: "BI", timezones: ["Africa/Bujumbura"] },
  { country: "Chad", countryCode: "TD", timezones: ["Africa/Ndjamena"] },
  { country: "Niger", countryCode: "NE", timezones: ["Africa/Niamey"] },
  { country: "Mali", countryCode: "ML", timezones: ["Africa/Bamako"] },
  { country: "Mauritania", countryCode: "MR", timezones: ["Africa/Nouakchott"] },
  { country: "Burkina Faso", countryCode: "BF", timezones: ["Africa/Ouagadougou"] },
  { country: "Benin", countryCode: "BJ", timezones: ["Africa/Porto-Novo"] },
  { country: "Togo", countryCode: "TG", timezones: ["Africa/Lome"] },
  { country: "Sierra Leone", countryCode: "SL", timezones: ["Africa/Freetown"] },
  { country: "Liberia", countryCode: "LR", timezones: ["Africa/Monrovia"] },
  { country: "Guinea", countryCode: "GN", timezones: ["Africa/Conakry"] },
  { country: "Guinea-Bissau", countryCode: "GW", timezones: ["Africa/Bissau"] },
  { country: "Gambia", countryCode: "GM", timezones: ["Africa/Banjul"] },
  { country: "Cape Verde", countryCode: "CV", timezones: ["Atlantic/Cape_Verde"] },
  { country: "Sao Tome and Principe", countryCode: "ST", timezones: ["Africa/Sao_Tome"] },
  { country: "Equatorial Guinea", countryCode: "GQ", timezones: ["Africa/Malabo"] },
  { country: "Gabon", countryCode: "GA", timezones: ["Africa/Libreville"] },
  { country: "Congo", countryCode: "CG", timezones: ["Africa/Brazzaville"] },
  { country: "Central African Republic", countryCode: "CF", timezones: ["Africa/Bangui"] },
  { country: "South Sudan", countryCode: "SS", timezones: ["Africa/Juba"] },
  { country: "Eritrea", countryCode: "ER", timezones: ["Africa/Asmara"] },
  { country: "Djibouti", countryCode: "DJ", timezones: ["Africa/Djibouti"] },
  { country: "Somalia", countryCode: "SO", timezones: ["Africa/Mogadishu"] },
  { country: "Lesotho", countryCode: "LS", timezones: ["Africa/Maseru"] },
  { country: "Eswatini", countryCode: "SZ", timezones: ["Africa/Mbabane"] },
  { country: "Mexico", countryCode: "MX", timezones: ["America/Mexico_City", "America/Cancun", "America/Merida", "America/Monterrey", "America/Matamoros", "America/Mazatlan", "America/Chihuahua", "America/Ojinaga", "America/Hermosillo", "America/Tijuana", "America/Bahia_Banderas"] },
  { country: "Argentina", countryCode: "AR", timezones: ["America/Argentina/Buenos_Aires", "America/Argentina/Cordoba", "America/Argentina/Salta", "America/Argentina/Jujuy", "America/Argentina/Tucuman", "America/Argentina/Catamarca", "America/Argentina/La_Rioja", "America/Argentina/San_Juan", "America/Argentina/Mendoza", "America/Argentina/San_Luis", "America/Argentina/Rio_Gallegos", "America/Argentina/Ushuaia"] },
  { country: "Colombia", countryCode: "CO", timezones: ["America/Bogota"] },
  { country: "Peru", countryCode: "PE", timezones: ["America/Lima"] },
  { country: "Chile", countryCode: "CL", timezones: ["America/Santiago", "America/Punta_Arenas"] },
  { country: "Ecuador", countryCode: "EC", timezones: ["America/Guayaquil", "Pacific/Galapagos"] },
  { country: "Bolivia", countryCode: "BO", timezones: ["America/La_Paz"] },
  { country: "Paraguay", countryCode: "PY", timezones: ["America/Asuncion"] },
  { country: "Uruguay", countryCode: "UY", timezones: ["America/Montevideo"] },
  { country: "Venezuela", countryCode: "VE", timezones: ["America/Caracas"] },
  { country: "Guyana", countryCode: "GY", timezones: ["America/Guyana"] },
  { country: "Suriname", countryCode: "SR", timezones: ["America/Paramaribo"] },
  { country: "French Guiana", countryCode: "GF", timezones: ["America/Cayenne"] },
  { country: "Cuba", countryCode: "CU", timezones: ["America/Havana"] },
  { country: "Jamaica", countryCode: "JM", timezones: ["America/Jamaica"] },
  { country: "Haiti", countryCode: "HT", timezones: ["America/Port-au-Prince"] },
  { country: "Dominican Republic", countryCode: "DO", timezones: ["America/Santo_Domingo"] },
  { country: "Puerto Rico", countryCode: "PR", timezones: ["America/Puerto_Rico"] },
  { country: "Bahamas", countryCode: "BS", timezones: ["America/Nassau"] },
  { country: "Trinidad and Tobago", countryCode: "TT", timezones: ["America/Port_of_Spain"] },
  { country: "Barbados", countryCode: "BB", timezones: ["America/Barbados"] },
  { country: "Belize", countryCode: "BZ", timezones: ["America/Belize"] },
  { country: "Guatemala", countryCode: "GT", timezones: ["America/Guatemala"] },
  { country: "Honduras", countryCode: "HN", timezones: ["America/Tegucigalpa"] },
  { country: "El Salvador", countryCode: "SV", timezones: ["America/El_Salvador"] },
  { country: "Nicaragua", countryCode: "NI", timezones: ["America/Managua"] },
  { country: "Costa Rica", countryCode: "CR", timezones: ["America/Costa_Rica"] },
  { country: "Panama", countryCode: "PA", timezones: ["America/Panama"] },
  { country: "Greenland", countryCode: "GL", timezones: ["America/Godthab", "America/Thule", "America/Danmarkshavn", "America/Scoresbysund", "America/Ittoqqortoormiit"] },
  { country: "New Zealand", countryCode: "NZ", timezones: ["Pacific/Auckland", "Pacific/Chatham"] },
  { country: "Papua New Guinea", countryCode: "PG", timezones: ["Pacific/Port_Moresby"] },
  { country: "Fiji", countryCode: "FJ", timezones: ["Pacific/Fiji"] },
  { country: "Guam", countryCode: "GU", timezones: ["Pacific/Guam"] },
  { country: "Northern Mariana Islands", countryCode: "MP", timezones: ["Pacific/Saipan"] },
  { country: "New Caledonia", countryCode: "NC", timezones: ["Pacific/Noumea"] },
  { country: "Solomon Islands", countryCode: "SB", timezones: ["Pacific/Guadalcanal"] },
  { country: "Vanuatu", countryCode: "VU", timezones: ["Pacific/Efate"] },
  { country: "Samoa", countryCode: "WS", timezones: ["Pacific/Apia"] },
  { country: "Tonga", countryCode: "TO", timezones: ["Pacific/Tongatapu"] },
  { country: "Kiribati", countryCode: "KI", timezones: ["Pacific/Tarawa", "Pacific/Kiritimati", "Pacific/Kwajalein", "Pacific/Majuro", "Pacific/Funafuti"] },
  { country: "Tuvalu", countryCode: "TV", timezones: ["Pacific/Funafuti"] },
  { country: "Nauru", countryCode: "NR", timezones: ["Pacific/Nauru"] },
  { country: "Palau", countryCode: "PW", timezones: ["Pacific/Palau"] },
  { country: "Marshall Islands", countryCode: "MH", timezones: ["Pacific/Majuro", "Pacific/Kwajalein"] },
  { country: "Micronesia", countryCode: "FM", timezones: ["Pacific/Chuuk", "Pacific/Pohnpei", "Pacific/Kosrae"] },
  { country: "Cook Islands", countryCode: "CK", timezones: ["Pacific/Rarotonga"] },
  { country: "French Polynesia", countryCode: "PF", timezones: ["Pacific/Tahiti", "Pacific/Marquesas"] },
  { country: "Wallis and Futuna", countryCode: "WF", timezones: ["Pacific/Wallis"] },
  { country: "American Samoa", countryCode: "AS", timezones: ["Pacific/Pago_Pago"] },
  { country: "Niue", countryCode: "NU", timezones: ["Pacific/Niue"] },
  { country: "Tokelau", countryCode: "TK", timezones: ["Pacific/Fakaofo"] },
  { country: "Pitcairn", countryCode: "PN", timezones: ["Pacific/Pitcairn"] },
  { country: "Iceland", countryCode: "IS", timezones: ["Atlantic/Reykjavik"] },
  { country: "Andorra", countryCode: "AD", timezones: ["Europe/Andorra"] },
  { country: "Gibraltar", countryCode: "GI", timezones: ["Europe/Gibraltar"] },
  { country: "Faroe Islands", countryCode: "FO", timezones: ["Atlantic/Faroe"] },
  { country: "Isle of Man", countryCode: "IM", timezones: ["Europe/Isle_of_Man"] },
  { country: "Jersey", countryCode: "JE", timezones: ["Europe/Jersey"] },
  { country: "Guernsey", countryCode: "GG", timezones: ["Europe/Guernsey"] },
  { country: "Monaco", countryCode: "MC", timezones: ["Europe/Monaco"] },
  { country: "San Marino", countryCode: "SM", timezones: ["Europe/San_Marino"] },
  { country: "Vatican", countryCode: "VA", timezones: ["Europe/Vatican"] },
  { country: "Liechtenstein", countryCode: "LI", timezones: ["Europe/Vaduz"] },
  { country: "Antarctica", countryCode: "AQ", timezones: ["Antarctica/Casey", "Antarctica/Davis", "Antarctica/DumontDUrville", "Antarctica/Macquarie", "Antarctica/Mawson", "Antarctica/McMurdo", "Antarctica/Palmer", "Antarctica/Rothera", "Antarctica/Syowa", "Antarctica/Troll", "Antarctica/Vostok"] },
];

const TIMEZONE_GROUPS = [
  { label: "UTC", timezones: ["UTC"] },
  {
    label: "Africa",
    timezones: [
      "Africa/Cairo", "Africa/Johannesburg", "Africa/Nairobi", "Africa/Lagos",
      "Africa/Casablanca", "Africa/Accra", "Africa/Addis_Ababa", "Africa/Algiers",
      "Africa/Asmara", "Africa/Bamako", "Africa/Bangui", "Africa/Banjul",
      "Africa/Bissau", "Africa/Blantyre", "Africa/Brazzaville", "Africa/Bujumbura",
      "Africa/Ceuta", "Africa/Conakry", "Africa/Dakar", "Africa/Dar_es_Salaam",
      "Africa/Djibouti", "Africa/Douala", "Africa/El_Aaiun", "Africa/Freetown",
      "Africa/Gaborone", "Africa/Harare", "Africa/Kampala", "Africa/Khartoum",
      "Africa/Kigali", "Africa/Kinshasa", "Africa/Libreville", "Africa/Lome",
      "Africa/Luanda", "Africa/Lubumbashi", "Africa/Lusaka", "Africa/Malabo",
      "Africa/Maputo", "Africa/Maseru", "Africa/Mbabane", "Africa/Mogadishu",
      "Africa/Monrovia", "Africa/Ndjamena", "Africa/Niamey", "Africa/Nouakchott",
      "Africa/Ouagadougou", "Africa/Porto-Novo", "Africa/Sao_Tome", "Africa/Tripoli",
      "Africa/Tunis", "Africa/Windhoek", "Africa/Juba", "Africa/Abidjan"
    ],
  },
  {
    label: "America",
    timezones: [
      "America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles",
      "America/Toronto", "America/Vancouver", "America/Mexico_City", "America/Sao_Paulo",
      "America/Argentina/Buenos_Aires", "America/Bogota", "America/Lima", "America/Santiago",
      "America/Anchorage", "America/Boise", "America/Caracas", "America/Guatemala",
      "America/Halifax", "America/Havana", "America/Indiana/Indianapolis", "America/Juneau",
      "America/La_Paz", "America/Louisville", "America/Montevideo", "America/Noronha",
      "America/North_Dakota/New_Salem", "America/Phoenix", "America/Port_of_Spain",
      "America/Puerto_Rico", "America/Recife", "America/Regina", "America/Rio_Branco",
      "America/Santarem", "America/Scoresbysund", "America/St_Johns", "America/Tegucigalpa",
      "America/Costa_Rica", "America/El_Salvador", "America/Managua", "America/Paramaribo",
      "America/Cayenne", "America/Guyana", "America/Port-au-Prince", "America/Santo_Domingo",
      "America/Nassau", "America/Barbados", "America/Belize", "America/Jamaica",
      "America/Merida", "America/Monterrey", "America/Matamoros", "America/Mazatlan",
      "America/Chihuahua", "America/Ojinaga", "America/Hermosillo", "America/Tijuana",
      "America/Bahia_Banderas", "America/Cancun", "America/Campo_Grande", "America/Cuiaba",
      "America/Araguaina", "America/Bahia", "America/Belem", "America/Manaus",
      "America/Fortaleza", "America/Rio_Branco", "America/Argentina/Cordoba",
      "America/Argentina/Salta", "America/Argentina/Jujuy", "America/Argentina/Tucuman",
      "America/Argentina/Catamarca", "America/Argentina/La_Rioja", "America/Argentina/San_Juan",
      "America/Argentina/Mendoza", "America/Argentina/San_Luis", "America/Argentina/Rio_Gallegos",
      "America/Argentina/Ushuaia", "America/Asuncion", "America/Punta_Arenas",
      "America/Godthab", "America/Thule", "America/Danmarkshavn", "America/Ittoqqortoormiit",
      "America/Montreal", "America/Nipigon", "America/Pangnirtung", "America/Rainy_River",
      "America/Resolute", "America/Swift_Current", "America/Thunder_Bay", "America/Whitehorse",
      "America/Iqaluit", "America/Inuvik", "America/Edmonton", "America/Winnipeg",
      "America/Detroit", "America/Menominee", "America/Metlakatla", "America/Nome",
      "America/Sitka", "America/Yakutat", "America/Adak", "America/Juneau"
    ],
  },
  {
    label: "Asia",
    timezones: [
      "Asia/Kolkata", "Asia/Tokyo", "Asia/Shanghai", "Asia/Singapore", "Asia/Dubai",
      "Asia/Riyadh", "Asia/Seoul", "Asia/Jakarta", "Asia/Bangkok", "Asia/Manila",
      "Asia/Kathmandu", "Asia/Colombo", "Asia/Amman", "Asia/Baghdad", "Asia/Baku",
      "Asia/Bishkek", "Asia/Brunei", "Asia/Chita", "Asia/Choibalsan", "Asia/Damascus",
      "Asia/Dili", "Asia/Dhaka", "Asia/Dushanbe", "Asia/Famagusta", "Asia/Gaza",
      "Asia/Hebron", "Asia/Ho_Chi_Minh", "Asia/Hong_Kong", "Asia/Hovd", "Asia/Irkutsk",
      "Asia/Jayapura", "Asia/Jerusalem", "Asia/Kabul", "Asia/Kamchatka", "Asia/Karachi",
      "Asia/Khandyga", "Asia/Krasnoyarsk", "Asia/Kuala_Lumpur", "Asia/Kuching",
      "Asia/Macau", "Asia/Magadan", "Asia/Makassar", "Asia/Muscat", "Asia/Nicosia",
      "Asia/Novokuznetsk", "Asia/Novosibirsk", "Asia/Omsk", "Asia/Oral", "Asia/Phnom_Penh",
      "Asia/Pontianak", "Asia/Pyongyang", "Asia/Qatar", "Asia/Qostanay", "Asia/Qyzylorda",
      "Asia/Sakhalin", "Asia/Samarkand", "Asia/Srednekolymsk", "Asia/Taipei", "Asia/Tashkent",
      "Asia/Tbilisi", "Asia/Tehran", "Asia/Thimphu", "Asia/Tomsk", "Asia/Ulaanbaatar",
      "Asia/Urumqi", "Asia/Ust-Nera", "Asia/Vientiane", "Asia/Vladivostok", "Asia/Yakutsk",
      "Asia/Yangon", "Asia/Yekaterinburg", "Asia/Yerevan", "Asia/Aden", "Asia/Aqtau",
      "Asia/Atyrau", "Asia/Bahrain", "Asia/Beirut", "Asia/Barnaul", "Asia/Kuwait"
    ],
  },
  {
    label: "Europe",
    timezones: [
      "Europe/London", "Europe/Paris", "Europe/Berlin", "Europe/Rome", "Europe/Madrid",
      "Europe/Amsterdam", "Europe/Brussels", "Europe/Moscow", "Europe/Istanbul",
      "Europe/Zurich", "Europe/Vienna", "Europe/Stockholm", "Europe/Oslo",
      "Europe/Copenhagen", "Europe/Helsinki", "Europe/Warsaw", "Europe/Athens",
      "Europe/Belgrade", "Europe/Bratislava", "Europe/Bucharest", "Europe/Budapest",
      "Europe/Chisinau", "Europe/Dublin", "Europe/Gibraltar", "Europe/Jersey",
      "Europe/Kaliningrad", "Europe/Kiev", "Europe/Lisbon", "Europe/Ljubljana",
      "Europe/Luxembourg", "Europe/Madrid", "Europe/Malta", "Europe/Mariehamn",
      "Europe/Minsk", "Europe/Monaco", "Europe/Nicosia", "Europe/Oslo", "Europe/Paris",
      "Europe/Podgorica", "Europe/Prague", "Europe/Riga", "Europe/Rome", "Europe/Samara",
      "Europe/San_Marino", "Europe/Sarajevo", "Europe/Saratov", "Europe/Simferopol",
      "Europe/Skopje", "Europe/Sofia", "Europe/Stockholm", "Europe/Tallinn",
      "Europe/Tirane", "Europe/Ulyanovsk", "Europe/Uzhgorod", "Europe/Vaduz",
      "Europe/Vatican", "Europe/Vienna", "Europe/Vilnius", "Europe/Volgograd",
      "Europe/Warsaw", "Europe/Zagreb", "Europe/Zaporozhye", "Europe/Zurich",
      "Europe/Andorra", "Europe/Astrakhan", "Europe/Isle_of_Man", "Europe/Kirov"
    ],
  },
  {
    label: "Atlantic",
    timezones: [
      "Atlantic/Azores", "Atlantic/Bermuda", "Atlantic/Canary", "Atlantic/Cape_Verde",
      "Atlantic/Faroe", "Atlantic/Madeira", "Atlantic/South_Georgia", "Atlantic/Stanley",
      "Atlantic/Reykjavik"
    ],
  },
  {
    label: "Australia",
    timezones: [
      "Australia/Sydney", "Australia/Melbourne", "Australia/Brisbane", "Australia/Perth",
      "Australia/Adelaide", "Australia/Darwin", "Australia/Hobart", "Australia/Lord_Howe",
      "Australia/Lindeman", "Australia/Broken_Hill"
    ],
  },
  {
    label: "Indian Ocean",
    timezones: [
      "Indian/Antananarivo", "Indian/Chagos", "Indian/Christmas", "Indian/Cocos",
      "Indian/Comoro", "Indian/Kerguelen", "Indian/Mahe", "Indian/Maldives",
      "Indian/Mauritius", "Indian/Mayotte", "Indian/Reunion"
    ],
  },
  {
    label: "Pacific",
    timezones: [
      "Pacific/Auckland", "Pacific/Fiji", "Pacific/Honolulu", "Pacific/Guam",
      "Pacific/Port_Moresby", "Pacific/Tahiti", "Pacific/Apia", "Pacific/Bougainville",
      "Pacific/Chatham", "Pacific/Chuuk", "Pacific/Easter", "Pacific/Efate",
      "Pacific/Enderbury", "Pacific/Fakaofo", "Pacific/Funafuti", "Pacific/Galapagos",
      "Pacific/Gambier", "Pacific/Guadalcanal", "Pacific/Kiritimati", "Pacific/Kosrae",
      "Pacific/Kwajalein", "Pacific/Majuro", "Pacific/Marquesas", "Pacific/Midway",
      "Pacific/Nauru", "Pacific/Niue", "Pacific/Norfolk", "Pacific/Noumea",
      "Pacific/Pago_Pago", "Pacific/Palau", "Pacific/Pitcairn", "Pacific/Pohnpei",
      "Pacific/Rarotonga", "Pacific/Saipan", "Pacific/Tarawa", "Pacific/Tongatapu",
      "Pacific/Wake", "Pacific/Wallis"
    ],
  },
  {
    label: "Antarctica",
    timezones: [
      "Antarctica/Casey", "Antarctica/Davis", "Antarctica/DumontDUrville",
      "Antarctica/Macquarie", "Antarctica/Mawson", "Antarctica/McMurdo",
      "Antarctica/Palmer", "Antarctica/Rothera", "Antarctica/Syowa", "Antarctica/Troll",
      "Antarctica/Vostok"
    ],
  },
];

let cachedSupported: string[] | null = null;

export function getSupportedTimezones(): string[] {
  if (cachedSupported) return cachedSupported;

  try {
    if (typeof Intl !== "undefined" && typeof Intl.supportedValuesOf === "function") {
      const result = Intl.supportedValuesOf("timeZone");
      if (Array.isArray(result) && result.length > 0) {
        const supportedSet = new Set(result);
        const fallback = TIMEZONE_GROUPS.flatMap((group) => group.timezones);
        for (const tz of fallback) {
          supportedSet.add(tz);
        }
        cachedSupported = Array.from(supportedSet).sort();
        return cachedSupported;
      }
    }
  } catch {
    // ignore
  }

  const all = TIMEZONE_GROUPS.flatMap((group) => group.timezones);
  cachedSupported = Array.from(new Set(all)).sort();
  return cachedSupported;
}

export function getTimezoneGroups() {
  try {
    const supported = new Set(getSupportedTimezones());

    return TIMEZONE_GROUPS.map((group) => ({
      label: group.label,
      timezones: group.timezones.filter((tz) => supported.has(tz)),
    })).filter((group) => group.timezones.length > 0);
  } catch {
    return TIMEZONE_GROUPS.map((group) => ({
      label: group.label,
      timezones: group.timezones,
    })).filter((group) => group.timezones.length > 0);
  }
}

const LEGACY_TIMEZONE_MAP: Record<string, string> = {
  "Asia/Calcutta": "Asia/Kolkata",
  "Asia/Rangoon": "Asia/Yangon",
  "Asia/Chongqing": "Asia/Shanghai",
  "Asia/Harbin": "Asia/Shanghai",
  "Asia/Ujung_Pandang": "Asia/Makassar",
  "Asia/Ulan_Bator": "Asia/Ulaanbaatar",
  "Australia/ACT": "Australia/Sydney",
  "Australia/LHI": "Australia/Lord_Howe",
  "Australia/NSW": "Australia/Sydney",
  "Australia/North": "Australia/Darwin",
  "Australia/Queensland": "Australia/Brisbane",
  "Australia/South": "Australia/Adelaide",
  "Australia/Tasmania": "Australia/Hobart",
  "Australia/Victoria": "Australia/Melbourne",
  "Australia/West": "Australia/Perth",
  "Australia/Yancowinna": "Australia/Broken_Hill",
  "Brazil/Acre": "America/Rio_Branco",
  "Brazil/DeNoronha": "America/Noronha",
  "Brazil/East": "America/Sao_Paulo",
  "Brazil/West": "America/Manaus",
  "Canada/Atlantic": "America/Halifax",
  "Canada/Central": "America/Winnipeg",
  "Canada/East-Saskatchewan": "America/Regina",
  "Canada/Eastern": "America/Toronto",
  "Canada/Mountain": "America/Edmonton",
  "Canada/Newfoundland": "America/St_Johns",
  "Canada/Pacific": "America/Vancouver",
  "Canada/Saskatchewan": "America/Regina",
  "Canada/Yukon": "America/Whitehorse",
  "Chile/Continental": "America/Santiago",
  "Chile/EasterIsland": "Pacific/Easter",
  "Cuba": "America/Havana",
  "Egypt": "Africa/Cairo",
  "Eire": "Europe/Dublin",
  "Etc/GMT": "UTC",
  "Etc/GMT+0": "UTC",
  "Etc/GMT-0": "UTC",
  "Etc/GMT0": "UTC",
  "Etc/Greenwich": "UTC",
  "Etc/UCT": "UTC",
  "Etc/UTC": "UTC",
  "Etc/Universal": "UTC",
  "Etc/Zulu": "UTC",
  "Europe/Belfast": "Europe/London",
  "Europe/Tiraspol": "Europe/Chisinau",
  "GB": "Europe/London",
  "GB-Eire": "Europe/London",
  "GMT": "UTC",
  "GMT+0": "UTC",
  "GMT-0": "UTC",
  "GMT0": "UTC",
  "Greenwich": "UTC",
  "Hongkong": "Asia/Hong_Kong",
  "Iceland": "Atlantic/Reykjavik",
  "Iran": "Asia/Tehran",
  "Israel": "Asia/Jerusalem",
  "Jamaica": "America/Jamaica",
  "Japan": "Asia/Tokyo",
  "Kwajalein": "Pacific/Kwajalein",
  "Libya": "Africa/Tripoli",
  "Mexico/BajaNorte": "America/Tijuana",
  "Mexico/BajaSur": "America/Mazatlan",
  "Mexico/General": "America/Mexico_City",
  "NZ": "Pacific/Auckland",
  "NZ-CHAT": "Pacific/Chatham",
  "Navajo": "America/Denver",
  "PRC": "Asia/Shanghai",
  "Pacific/Samoa": "Pacific/Pago_Pago",
  "Poland": "Europe/Warsaw",
  "Portugal": "Europe/Lisbon",
  "ROC": "Asia/Taipei",
  "ROK": "Asia/Seoul",
  "Singapore": "Asia/Singapore",
  "Turkey": "Europe/Istanbul",
  "UCT": "UTC",
  "US/Alaska": "America/Anchorage",
  "US/Aleutian": "America/Adak",
  "US/Arizona": "America/Phoenix",
  "US/Central": "America/Chicago",
  "US/East-Indiana": "America/Indiana/Indianapolis",
  "US/Eastern": "America/New_York",
  "US/Hawaii": "Pacific/Honolulu",
  "US/Indiana-Starke": "America/Indiana/Knox",
  "US/Michigan": "America/Detroit",
  "US/Mountain": "America/Denver",
  "US/Pacific": "America/Los_Angeles",
  "US/Samoa": "Pacific/Pago_Pago",
  "UTC": "UTC",
  "Universal": "UTC",
  "W-SU": "Europe/Moscow",
  "Zulu": "UTC",
};

export function normalizeTimezone(timezone: string | null | undefined): string {
  if (!timezone) return "UTC";

  const trimmed = timezone.trim();
  if (!trimmed) return "UTC";

  if (LEGACY_TIMEZONE_MAP[trimmed]) {
    return LEGACY_TIMEZONE_MAP[trimmed];
  }

  if (isValidTimezone(trimmed)) return trimmed;

  return "UTC";
}

export function getDetectedTimezone(): string {
  if (typeof window === "undefined") return "UTC";

  try {
    const detected = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (detected) {
      return normalizeTimezone(detected);
    }
  } catch {
    // ignore
  }

  return "UTC";
}

export function isValidTimezone(timezone: string | null | undefined): boolean {
  if (!timezone) return false;

  const trimmed = timezone.trim();
  if (!trimmed) return false;

  if (LEGACY_TIMEZONE_MAP[trimmed]) return true;

  const supported = getSupportedTimezones();
  return supported.includes(trimmed);
}

export function getUtcOffset(timezone: string, date: Date = new Date()): string {
  try {
    const safeTimezone = normalizeTimezone(timezone);
    const formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: safeTimezone,
      timeZoneName: "longOffset",
    } satisfies Intl.DateTimeFormatOptions);

    const parts = formatter.formatToParts(date);
    const tzPart = parts.find((part) => part.type === "timeZoneName");

    if (tzPart && tzPart.value) {
      const match = tzPart.value.match(/GMT([+-]\d{1,2}(?::\d{2})?)/i);
      if (match?.[1]) {
        return `UTC${match[1]}`;
      }
    }

    return "UTC";
  } catch {
    return "UTC";
  }
}

export function getTimezoneLabel(timezone: string, date: Date = new Date()): string {
  try {
    const offset = getUtcOffset(timezone, date);
    const normalized = normalizeTimezone(timezone);

    if (normalized === "UTC") return `UTC (${offset})`;

    const parts = normalized.split("/");
    const cityLabel = parts[parts.length - 1].replace(/_/g, " ");

    return `${cityLabel} (${offset})`;
  } catch {
    return timezone || "UTC";
  }
}

export const TIMEZONE_CHANGE_EVENT = "tunex:timezone-changed";

export function getGreeting(timezone?: string | null): "Good Morning" | "Good Afternoon" | "Good Evening" | "Good Night" {
  const safeTimezone = isValidTimezone(timezone || "") ? normalizeTimezone(timezone as string) : "UTC";

  try {
    const hour = Number(
      new Intl.DateTimeFormat("en-US", {
        timeZone: safeTimezone,
        hour: "numeric",
        hour12: false,
      }).format()
    );

    if (hour >= 5 && hour < 12) return "Good Morning";
    if (hour >= 12 && hour < 17) return "Good Afternoon";
    if (hour >= 17 && hour < 21) return "Good Evening";
    return "Good Night";
  } catch {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return "Good Morning";
    if (hour >= 12 && hour < 17) return "Good Afternoon";
    if (hour >= 17 && hour < 21) return "Good Evening";
    return "Good Night";
  }
}

export function getNextGreetingChange(timezone?: string | null): number {
  const safeTimezone = isValidTimezone(timezone || "") ? normalizeTimezone(timezone as string) : "UTC";

  try {
    const now = new Date();
    const formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: safeTimezone,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });
    const parts = formatter.formatToParts(now);
    const get = (t: string) => parseInt(parts.find((p) => p.type === t)?.value || "0", 10);
    const hour = get("hour") === 24 ? 0 : get("hour");
    const minute = get("minute");
    const second = get("second");
    const currentMinutes = hour * 60 + minute + second / 60;

    const boundaries: number[] = [5 * 60, 12 * 60, 17 * 60, 21 * 60];
    let nextBoundary = 24 * 60 + 5 * 60;
    for (const b of boundaries) {
      if (b > currentMinutes) {
        nextBoundary = b;
        break;
      }
    }

    const diffMinutes = nextBoundary - currentMinutes;
    const delay = Math.max(1000, Math.floor(diffMinutes * 60 * 1000));
    return delay;
  } catch {
    return 60 * 60 * 1000;
  }
}

export function dispatchTimezoneChange(timezone: string): void {
  if (typeof window === "undefined") return;
  try {
    window.dispatchEvent(
      new CustomEvent(TIMEZONE_CHANGE_EVENT, { detail: { timezone } })
    );
  } catch {
    // ignore
  }
}

export function convertDateToTimezone(date: Date, timezone: string): Date {
  try {
    const safeTimezone = normalizeTimezone(timezone);
    const formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: safeTimezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });

    const parts = formatter.formatToParts(date);
    const get = (type: string) => Number(parts.find((p) => p.type === type)?.value || "0");

    return new Date(
      get("year"),
      get("month") - 1,
      get("day"),
      get("hour"),
      get("minute"),
      get("second")
    );
  } catch {
    return date;
  }
}

export function getCountryTimezoneOptions(): TimezoneOption[] {
  const supported = new Set(getSupportedTimezones());
  const options: TimezoneOption[] = [];

  for (const entry of COUNTRY_TIMEZONE_ENTRIES) {
    if (EXCLUDED_COUNTRIES.has(entry.country)) continue;

    for (const timezone of entry.timezones) {
      if (!supported.has(timezone)) continue;

      const normalized = normalizeTimezone(timezone);
      const offset = getUtcOffset(normalized);

      options.push({
        country: entry.country,
        countryCode: entry.countryCode,
        timezone: normalized,
        label: `${entry.country} — ${normalized}`,
        utcOffset: offset,
      });
    }
  }

  const seen = new Set<string>();
  const unique = options.filter((option) => {
    const key = `${option.countryCode}-${option.timezone}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  const detected = getDetectedTimezone();

  return unique.sort((a, b) => {
    const aIsDetected = a.timezone === detected ? 1 : 0;
    const bIsDetected = b.timezone === detected ? 1 : 0;

    if (aIsDetected !== bIsDetected) return bIsDetected - aIsDetected;

    const aIsIndia = a.country === "India" ? 1 : 0;
    const bIsIndia = b.country === "India" ? 1 : 0;

    if (aIsIndia !== bIsIndia) return bIsIndia - aIsIndia;

    return a.country.localeCompare(b.country);
  });
}

export function getTimezoneLabelForOption(option: TimezoneOption): string {
  return `${option.country} — ${option.timezone} (${option.utcOffset})`;
}

// ============================================================================
// Unified local-time calculation (single source of truth for ALL components)
// ============================================================================

export type Greeting = "Good Morning" | "Good Afternoon" | "Good Evening" | "Good Night";
export type DayPeriod = "morning" | "afternoon" | "evening" | "night";

export interface ZonedTimeParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  weekday: number; // 0 = Sunday
  millisecond: number;
}

export interface ZonedTime extends ZonedTimeParts {
  date: Date;
  timezone: string;
  utcOffset: string;
  greeting: Greeting;
  dayPeriod: DayPeriod;
  formatted12: string; // e.g. "12:10 AM"
  formatted24: string; // e.g. "00:10"
  dateLong: string;   // e.g. "Saturday, September 5"
  dateShort: string;  // e.g. "Sep 5, 2026"
  timeWithSeconds12: string; // e.g. "12:10:45 AM"
  timeWithSeconds24: string; // e.g. "00:10:45"
  iso: string;        // ISO date string
}

const WEEKDAY_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTH_LONG = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const MONTH_SHORT = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

export function getGreetingFromHour(hour: number): Greeting {
  if (hour >= 5 && hour < 12) return "Good Morning";
  if (hour >= 12 && hour < 17) return "Good Afternoon";
  if (hour >= 17 && hour < 21) return "Good Evening";
  return "Good Night";
}

export function getDayPeriodFromHour(hour: number): DayPeriod {
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 17) return "afternoon";
  if (hour >= 17 && hour < 21) return "evening";
  return "night";
}

export function getZonedParts(date: Date, timezone: string | null | undefined): ZonedTimeParts {
  const safeTimezone = isValidTimezone(timezone || "") ? normalizeTimezone(timezone as string) : "UTC";
  try {
    const formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: safeTimezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
      weekday: "short",
    });
    const parts = formatter.formatToParts(date);
    const get = (t: string) => Number(parts.find((p) => p.type === t)?.value || "0");
    const weekdayShort = parts.find((p) => p.type === "weekday")?.value || "Sun";
    const weekdayIndex = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(weekdayShort);
    let hour = get("hour");
    if (hour === 24) hour = 0;
    return {
      year: get("year"),
      month: get("month"),
      day: get("day"),
      hour,
      minute: get("minute"),
      second: get("second"),
      weekday: weekdayIndex === -1 ? 0 : weekdayIndex,
      millisecond: date.getUTCMilliseconds(),
    };
  } catch {
    return {
      year: date.getUTCFullYear(),
      month: date.getUTCMonth() + 1,
      day: date.getUTCDate(),
      hour: date.getUTCHours(),
      minute: date.getUTCMinutes(),
      second: date.getUTCSeconds(),
      weekday: date.getUTCDay(),
      millisecond: date.getUTCMilliseconds(),
    };
  }
}

export function getZonedTime(date: Date, timezone: string | null | undefined): ZonedTime {
  const safeTimezone = isValidTimezone(timezone || "") ? normalizeTimezone(timezone as string) : "UTC";
  const parts = getZonedParts(date, safeTimezone);
  const hour12 = parts.hour % 12 === 0 ? 12 : parts.hour % 12;
  const ampm = parts.hour >= 12 ? "PM" : "AM";
  const formatted12 = `${hour12}:${pad2(parts.minute)} ${ampm}`;
  const formatted24 = `${pad2(parts.hour)}:${pad2(parts.minute)}`;
  const timeWithSeconds12 = `${hour12}:${pad2(parts.minute)}:${pad2(parts.second)} ${ampm}`;
  const timeWithSeconds24 = `${pad2(parts.hour)}:${pad2(parts.minute)}:${pad2(parts.second)}`;
  const dateLong = `${WEEKDAY_LONG[parts.weekday]}, ${MONTH_LONG[parts.month - 1]} ${parts.day}`;
  const dateShort = `${MONTH_SHORT[parts.month - 1]} ${parts.day}, ${parts.year}`;
  const iso = `${parts.year}-${pad2(parts.month)}-${pad2(parts.day)}T${pad2(parts.hour)}:${pad2(parts.minute)}:${pad2(parts.second)}`;
  return {
    ...parts,
    date,
    timezone: safeTimezone,
    utcOffset: getUtcOffset(safeTimezone, date),
    greeting: getGreetingFromHour(parts.hour),
    dayPeriod: getDayPeriodFromHour(parts.hour),
    formatted12,
    formatted24,
    dateLong,
    dateShort,
    timeWithSeconds12,
    timeWithSeconds24,
    iso,
  };
}

export function formatTimeInTimezone(date: Date, timezone: string | null | undefined, hour12 = true): string {
  const z = getZonedTime(date, timezone);
  return hour12 ? z.formatted12 : z.formatted24;
}

export function formatDateInTimezone(date: Date, timezone: string | null | undefined): string {
  return getZonedTime(date, timezone).dateLong;
}

// ============================================================================
// Timezone -> City / Location (used for weather display + "📍 Cuttack, India")
// ============================================================================

export interface TimezoneLocation {
  city: string;
  country: string;
  countryCode: string;
  lat: number;
  lon: number;
}

const TIMEZONE_LOCATION_MAP: Record<string, TimezoneLocation> = {
  "Asia/Kolkata": { city: "Kolkata", country: "India", countryCode: "IN", lat: 22.5726, lon: 88.3639 },
  "America/New_York": { city: "New York", country: "United States", countryCode: "US", lat: 40.7128, lon: -74.006 },
  "America/Los_Angeles": { city: "Los Angeles", country: "United States", countryCode: "US", lat: 34.0522, lon: -118.2437 },
  "America/Chicago": { city: "Chicago", country: "United States", countryCode: "US", lat: 41.8781, lon: -87.6298 },
  "America/Denver": { city: "Denver", country: "United States", countryCode: "US", lat: 39.7392, lon: -104.9903 },
  "America/Toronto": { city: "Toronto", country: "Canada", countryCode: "CA", lat: 43.6532, lon: -79.3832 },
  "America/Vancouver": { city: "Vancouver", country: "Canada", countryCode: "CA", lat: 49.2827, lon: -123.1207 },
  "America/Mexico_City": { city: "Mexico City", country: "Mexico", countryCode: "MX", lat: 19.4326, lon: -99.1332 },
  "America/Sao_Paulo": { city: "São Paulo", country: "Brazil", countryCode: "BR", lat: -23.5505, lon: -46.6333 },
  "America/Buenos_Aires": { city: "Buenos Aires", country: "Argentina", countryCode: "AR", lat: -34.6037, lon: -58.3816 },
  "Europe/London": { city: "London", country: "United Kingdom", countryCode: "GB", lat: 51.5074, lon: -0.1278 },
  "Europe/Paris": { city: "Paris", country: "France", countryCode: "FR", lat: 48.8566, lon: 2.3522 },
  "Europe/Berlin": { city: "Berlin", country: "Germany", countryCode: "DE", lat: 52.52, lon: 13.405 },
  "Europe/Madrid": { city: "Madrid", country: "Spain", countryCode: "ES", lat: 40.4168, lon: -3.7038 },
  "Europe/Rome": { city: "Rome", country: "Italy", countryCode: "IT", lat: 41.9028, lon: 12.4964 },
  "Europe/Moscow": { city: "Moscow", country: "Russia", countryCode: "RU", lat: 55.7558, lon: 37.6173 },
  "Europe/Istanbul": { city: "Istanbul", country: "Turkey", countryCode: "TR", lat: 41.0082, lon: 28.9784 },
  "Europe/Amsterdam": { city: "Amsterdam", country: "Netherlands", countryCode: "NL", lat: 52.3676, lon: 4.9041 },
  "Europe/Stockholm": { city: "Stockholm", country: "Sweden", countryCode: "SE", lat: 59.3293, lon: 18.0686 },
  "Europe/Zurich": { city: "Zurich", country: "Switzerland", countryCode: "CH", lat: 47.3769, lon: 8.5417 },
  "Europe/Dublin": { city: "Dublin", country: "Ireland", countryCode: "IE", lat: 53.3498, lon: -6.2603 },
  "Asia/Tokyo": { city: "Tokyo", country: "Japan", countryCode: "JP", lat: 35.6762, lon: 139.6503 },
  "Asia/Shanghai": { city: "Shanghai", country: "China", countryCode: "CN", lat: 31.2304, lon: 121.4737 },
  "Asia/Seoul": { city: "Seoul", country: "South Korea", countryCode: "KR", lat: 37.5665, lon: 126.978 },
  "Asia/Singapore": { city: "Singapore", country: "Singapore", countryCode: "SG", lat: 1.3521, lon: 103.8198 },
  "Asia/Hong_Kong": { city: "Hong Kong", country: "Hong Kong", countryCode: "HK", lat: 22.3193, lon: 114.1694 },
  "Asia/Dubai": { city: "Dubai", country: "United Arab Emirates", countryCode: "AE", lat: 25.2048, lon: 55.2708 },
  "Asia/Riyadh": { city: "Riyadh", country: "Saudi Arabia", countryCode: "SA", lat: 24.7136, lon: 46.6753 },
  "Asia/Bangkok": { city: "Bangkok", country: "Thailand", countryCode: "TH", lat: 13.7563, lon: 100.5018 },
  "Asia/Jakarta": { city: "Jakarta", country: "Indonesia", countryCode: "ID", lat: -6.2088, lon: 106.8456 },
  "Asia/Manila": { city: "Manila", country: "Philippines", countryCode: "PH", lat: 14.5995, lon: 120.9842 },
  "Asia/Karachi": { city: "Karachi", country: "Pakistan", countryCode: "PK", lat: 24.8607, lon: 67.0011 },
  "Asia/Dhaka": { city: "Dhaka", country: "Bangladesh", countryCode: "BD", lat: 23.8103, lon: 90.4125 },
  "Asia/Tehran": { city: "Tehran", country: "Iran", countryCode: "IR", lat: 35.6892, lon: 51.389 },
  "Asia/Jerusalem": { city: "Jerusalem", country: "Israel", countryCode: "IL", lat: 31.7683, lon: 35.2137 },
  "Asia/Kathmandu": { city: "Kathmandu", country: "Nepal", countryCode: "NP", lat: 27.7172, lon: 85.324 },
  "Australia/Sydney": { city: "Sydney", country: "Australia", countryCode: "AU", lat: -33.8688, lon: 151.2093 },
  "Australia/Melbourne": { city: "Melbourne", country: "Australia", countryCode: "AU", lat: -37.8136, lon: 144.9631 },
  "Australia/Brisbane": { city: "Brisbane", country: "Australia", countryCode: "AU", lat: -27.4698, lon: 153.0251 },
  "Australia/Perth": { city: "Perth", country: "Australia", countryCode: "AU", lat: -31.9505, lon: 115.8605 },
  "Pacific/Auckland": { city: "Auckland", country: "New Zealand", countryCode: "NZ", lat: -36.8485, lon: 174.7633 },
  "Africa/Cairo": { city: "Cairo", country: "Egypt", countryCode: "EG", lat: 30.0444, lon: 31.2357 },
  "Africa/Johannesburg": { city: "Johannesburg", country: "South Africa", countryCode: "ZA", lat: -26.2041, lon: 28.0473 },
  "Africa/Lagos": { city: "Lagos", country: "Nigeria", countryCode: "NG", lat: 6.5244, lon: 3.3792 },
  "Africa/Nairobi": { city: "Nairobi", country: "Kenya", countryCode: "KE", lat: -1.2921, lon: 36.8219 },
  "Africa/Casablanca": { city: "Casablanca", country: "Morocco", countryCode: "MA", lat: 33.5731, lon: -7.5898 },
  "UTC": { city: "UTC", country: "Coordinated Universal Time", countryCode: "UN", lat: 0, lon: 0 },
};

export function getLocationForTimezone(timezone: string | null | undefined): TimezoneLocation {
  const safe = isValidTimezone(timezone || "") ? normalizeTimezone(timezone as string) : "UTC";
  if (TIMEZONE_LOCATION_MAP[safe]) return TIMEZONE_LOCATION_MAP[safe];

  // Derive a best-effort city name from the IANA zone ("Asia/Kolkata" -> "Kolkata").
  const parts = safe.split("/");
  const last = parts[parts.length - 1] || safe;
  const city = last.replace(/_/g, " ");
  const country = parts.length > 1 ? parts[0].replace(/_/g, " ") : city;
  return {
    city,
    country,
    countryCode: "",
    lat: 0,
    lon: 0,
  };
}
