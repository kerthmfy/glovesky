/* Fuel station brands for the offline station picker.
   Global brand list aggregated from OpenStreetMap amenity=fuel "brand" tags
   (© OpenStreetMap contributors, Open Database License 1.0 — see
   web/licenses/OpenStreetMap-ODbL.txt), plus curated country brand lists.
   Bundled offline: no network or location access is used. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GloveskyStations = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  return {
    popular: [
        "Shell", "BP", "Esso", "Chevron", "Mobil", "Exxon",
        "Circle K", "TotalEnergies", "中国石化", "ENEOS", "Repsol", "Indian Oil",
        "Total", "Pemex", "Sunoco", "Marathon", "Ipiranga", "Speedway",
        "Eni", "Valero", "Q8", "Pertamina", "BR", "7-Eleven",
        "Лукойл", "IP", "Texaco", "中国石油", "Citgo", "Orlen",
        "Avia", "Petron", "Hindustan Petroleum", "Aral", "Роснефть", "Bharat Petroleum"
    ],
    countries: {
      "AR": {
        name: "Argentina",
        brands: [
          "YPF", "Shell", "Axion", "Puma", "Gulf", "Petrobras",
          "Dapsa", "Refinor"
        ]
      },
      "AU": {
        name: "Australia",
        brands: [
          "Ampol", "Caltex", "BP", "Shell", "Mobil", "United Petroleum",
          "7-Eleven", "Coles Express", "Woolworths", "Liberty", "Vibe", "Puma",
          "Reddy Express"
        ]
      },
      "AT": {
        name: "Austria",
        brands: [
          "OMV", "Shell", "BP", "Esso", "Jet", "Avanti",
          "Doppler", "Turmöl", "Eni", "Agip", "RWA", "Lagerhaus"
        ]
      },
      "BD": {
        name: "Bangladesh",
        brands: [
          "Padma Oil", "Meghna Petroleum", "Jamuna Oil", "Shell", "Chevron", "TotalEnergies"
        ]
      },
      "BE": {
        name: "Belgium",
        brands: [
          "TotalEnergies", "Shell", "Esso", "Q8", "Texaco", "Gulf",
          "Agip", "DATS 24", "Colruyt", "Delhaize", "Carrefour"
        ]
      },
      "BR": {
        name: "Brazil",
        brands: [
          "BR", "Petrobras", "Shell", "Ipiranga", "Raízen", "Chevron",
          "Repsol", "TotalEnergies", "Ale", "Rodoil"
        ]
      },
      "CA": {
        name: "Canada",
        brands: [
          "Petro-Canada", "Esso", "Shell", "Canadian Tire Gas+", "Ultramar", "Pioneer",
          "Fas Gas", "MacEwen", "Husky", "Co-op", "Chevron", "Mobil",
          "7-Eleven", "Costco", "Irving", "Parkland", "Couche-Tard"
        ]
      },
      "CL": {
        name: "Chile",
        brands: [
          "Copec", "Shell", "Petrobras", "Terpel", "Pronto"
        ]
      },
      "CN": {
        name: "China",
        brands: [
          "Sinopec", "PetroChina", "CNOOC", "Shell", "BP", "TotalEnergies",
          "ExxonMobil", "中国石化", "中国石油"
        ]
      },
      "CO": {
        name: "Colombia",
        brands: [
          "Ecopetrol", "Terpel", "Biomax", "Chevron", "Shell", "Mobil",
          "Primax"
        ]
      },
      "CZ": {
        name: "Czechia",
        brands: [
          "Orlen", "Benzina", "Shell", "OMV", "EuroOil", "MOL",
          "Circle K", "Globus", "Makro", "Tank Ono"
        ]
      },
      "DK": {
        name: "Denmark",
        brands: [
          "Circle K", "Shell", "Q8", "Uno-X", "F24", "Go'on",
          "Oils"
        ]
      },
      "EC": {
        name: "Ecuador",
        brands: [
          "Petroecuador", "Terpel", "Primax", "Mobil", "Shell"
        ]
      },
      "EG": {
        name: "Egypt",
        brands: [
          "Misr Petroleum", "TotalEnergies", "Shell", "BP", "Mobil", "Taqa",
          "Watanya"
        ]
      },
      "FI": {
        name: "Finland",
        brands: [
          "Neste", "St1", "Teboil", "Shell", "ABC", "SEO"
        ]
      },
      "FR": {
        name: "France",
        brands: [
          "TotalEnergies", "Esso", "Shell", "BP", "Intermarché", "Carrefour",
          "Leclerc", "Avia", "Système U", "Casino", "Netto", "Agip",
          "Eni", "Dyneff", "Picoty", "Vito"
        ]
      },
      "DE": {
        name: "Germany",
        brands: [
          "Aral", "Shell", "Esso", "TotalEnergies", "Jet", "Avia",
          "Agip", "Eni", "OMV", "Westfalen", "HEM", "Oil!",
          "Sprint", "Q1", "Raiffeisen", "Globus"
        ]
      },
      "HK": {
        name: "Hong Kong",
        brands: [
          "Shell", "Esso", "Caltex", "Sinopec", "PetroChina"
        ]
      },
      "HU": {
        name: "Hungary",
        brands: [
          "MOL", "Shell", "OMV", "Lukoil", "Auchan", "Tesco",
          "Coop", "Avia", "Mobil"
        ]
      },
      "IN": {
        name: "India",
        brands: [
          "Indian Oil", "Bharat Petroleum", "Hindustan Petroleum", "Shell", "Reliance", "Nayara",
          "Jio-BP", "HP", "IOC", "Essar"
        ]
      },
      "ID": {
        name: "Indonesia",
        brands: [
          "Pertamina", "Shell", "BP", "TotalEnergies", "Vivo", "AKR",
          "MPG", "Petronas"
        ]
      },
      "IE": {
        name: "Ireland",
        brands: [
          "Applegreen", "Circle K", "Maxol", "Topaz", "Texaco", "Shell",
          "Esso", "Inver", "Certa"
        ]
      },
      "IT": {
        name: "Italy",
        brands: [
          "Eni", "Agip", "IP", "Q8", "Esso", "Shell",
          "Tamoil", "TotalErg", "Api", "Erg", "Beyfin", "Costantin",
          "San Marco Petroli", "Retitalia"
        ]
      },
      "JP": {
        name: "Japan",
        brands: [
          "ENEOS", "Idemitsu", "Cosmo", "Shell", "Esso", "Mobil",
          "Kygnus", "Solato", "Apollo"
        ]
      },
      "KE": {
        name: "Kenya",
        brands: [
          "Vivo Energy", "Shell", "TotalEnergies", "Rubis", "OLA Energy", "KenolKobil",
          "Hashi"
        ]
      },
      "KW": {
        name: "Kuwait",
        brands: [
          "Q8", "Kuwait Petroleum", "KNPC", "Shell", "TotalEnergies"
        ]
      },
      "MY": {
        name: "Malaysia",
        brands: [
          "Petronas", "Shell", "Petron", "Caltex", "BHPetrol", "Esso",
          "BP", "TotalEnergies"
        ]
      },
      "MX": {
        name: "Mexico",
        brands: [
          "Pemex", "Shell", "BP", "Chevron", "Mobil", "TotalEnergies",
          "G500", "Oxxo Gas", "Petro-7", "La Gas", "Hidrosina", "Akron",
          "Repsol", "Gulf"
        ]
      },
      "MA": {
        name: "Morocco",
        brands: [
          "Afriquia", "Shell", "TotalEnergies", "Vivo Energy", "Petrom", "Winxo",
          "Oilybia"
        ]
      },
      "NL": {
        name: "Netherlands",
        brands: [
          "Shell", "BP", "Esso", "TotalEnergies", "Texaco", "Q8",
          "Tango", "TinQ", "Gulf", "Brand Oil", "Argos"
        ]
      },
      "NZ": {
        name: "New Zealand",
        brands: [
          "Z Energy", "BP", "Mobil", "Gull", "Waitomo", "Challenge",
          "NPD", "Farmlands", "McKeowns"
        ]
      },
      "NG": {
        name: "Nigeria",
        brands: [
          "NNPC", "Oando", "TotalEnergies", "Shell", "Mobil", "Forte Oil",
          "Conoil", "MRS", "NIPCO"
        ]
      },
      "NO": {
        name: "Norway",
        brands: [
          "Circle K", "Shell", "Esso", "Uno-X", "YX", "Best",
          "St1", "Felleskjøpet", "Driv"
        ]
      },
      "OM": {
        name: "Oman",
        brands: [
          "Oman Oil", "Shell", "BP", "TotalEnergies", "Al Maha"
        ]
      },
      "PK": {
        name: "Pakistan",
        brands: [
          "Pakistan State Oil", "PSO", "Shell", "TotalEnergies", "Hascol", "Attock Petroleum",
          "Gas & Oil Pakistan", "GO"
        ]
      },
      "PE": {
        name: "Peru",
        brands: [
          "Petroperú", "Repsol", "Primax", "Shell", "Mobil", "Puma",
          "Terpel"
        ]
      },
      "PH": {
        name: "Philippines",
        brands: [
          "Petron", "Shell", "Pilipinas Shell", "Caltex", "Seaoil", "Phoenix Petroleum",
          "Phoenix", "Flying V", "Unioil", "PTT", "TotalEnergies", "Eastern Petroleum",
          "Cleanfuel", "Jetti", "Jetti Gas Station", "RePhil", "Smart Gas", "Zitron",
          "Hebron", "One Fuels", "Marine Fuel", "PetroGazz", "Supreme Gas", "Unioil - Sumulong Circle"
        ]
      },
      "PL": {
        name: "Poland",
        brands: [
          "Orlen", "BP", "Shell", "Lotos", "Circle K", "Moya",
          "Amic", "Huzar", "Groszek", "Avia", "TotalEnergies", "Intermarché"
        ]
      },
      "PT": {
        name: "Portugal",
        brands: [
          "Galp", "Repsol", "BP", "Shell", "Cepsa", "Prio",
          "Intermarché", "Continente", "Auchan", "Jumbo"
        ]
      },
      "QA": {
        name: "Qatar",
        brands: [
          "Woqod", "QatarFuel", "Shell", "BP", "TotalEnergies"
        ]
      },
      "RO": {
        name: "Romania",
        brands: [
          "OMV Petrom", "Rompetrol", "Lukoil", "MOL", "Shell", "Socar",
          "Petrom"
        ]
      },
      "RU": {
        name: "Russia",
        brands: [
          "Lukoil", "Лукойл", "Rosneft", "Роснефть", "Gazpromneft", "Газпромнефть",
          "Tatneft", "Татнефть", "Bashneft", "TNK", "Shell", "BP"
        ]
      },
      "SA": {
        name: "Saudi Arabia",
        brands: [
          "Saudi Aramco", "Petromin", "Shell", "TotalEnergies", "Mobil", "Aldrees",
          "Naft"
        ]
      },
      "SG": {
        name: "Singapore",
        brands: [
          "Shell", "Esso", "Caltex", "SPC", "Sinopec", "Petron",
          "TotalEnergies", "BP"
        ]
      },
      "SK": {
        name: "Slovakia",
        brands: [
          "Slovnaft", "OMV", "Shell", "EuroOil", "MOL", "Lukoil",
          "Gas"
        ]
      },
      "ZA": {
        name: "South Africa",
        brands: [
          "Engen", "Sasol", "Shell", "BP", "TotalEnergies", "Caltex",
          "Astron", "Puma"
        ]
      },
      "KR": {
        name: "South Korea",
        brands: [
          "SK Energy", "GS Caltex", "S-Oil", "Hyundai Oilbank", "Shell", "BP",
          "NH-Oil Bank"
        ]
      },
      "ES": {
        name: "Spain",
        brands: [
          "Repsol", "Cepsa", "BP", "Shell", "Galp", "TotalEnergies",
          "Ballenoil", "Petroprix", "Plenoil", "Campsa", "Eni", "Q8",
          "Carrefour", "Alcampo"
        ]
      },
      "LK": {
        name: "Sri Lanka",
        brands: [
          "Ceylon Petroleum", "Ceypetco", "Lanka IOC", "Shell", "Sinopec"
        ]
      },
      "SE": {
        name: "Sweden",
        brands: [
          "Circle K", "OKQ8", "Preem", "Shell", "St1", "Ingo",
          "Tanka", "Qstar", "Din-X"
        ]
      },
      "CH": {
        name: "Switzerland",
        brands: [
          "Shell", "BP", "Esso", "Tamoil", "Agrola", "Avia",
          "Coop", "Migrol", "Ruedi Rüssel", "Landi", "Socar"
        ]
      },
      "TW": {
        name: "Taiwan",
        brands: [
          "CPC Corporation", "Formosa Petrochemical", "Shell", "TotalEnergies"
        ]
      },
      "TH": {
        name: "Thailand",
        brands: [
          "PTT", "Bangchak", "Shell", "Caltex", "Esso", "TotalEnergies",
          "PTG", "Susco", "Pure"
        ]
      },
      "TR": {
        name: "Türkiye",
        brands: [
          "Petrol Ofisi", "Opet", "Shell", "BP", "TotalEnergies", "Aytemiz",
          "TP", "Kadoil", "Alpet", "Moil", "Sunpet", "Lukoil"
        ]
      },
      "UA": {
        name: "Ukraine",
        brands: [
          "WOG", "OKKO", "SOCAR", "Amic", "KLO", "Parallel",
          "UPG", "Shell", "Avias"
        ]
      },
      "AE": {
        name: "United Arab Emirates",
        brands: [
          "ADNOC", "ENOC", "Shell", "BP", "TotalEnergies", "Emarat",
          "Mobil"
        ]
      },
      "GB": {
        name: "United Kingdom",
        brands: [
          "Shell", "BP", "Esso", "Texaco", "TotalEnergies", "Morrisons",
          "Tesco", "Sainsbury's", "Asda", "Gulf", "Jet", "Murco",
          "Applegreen", "Circle K", "Moto", "Welcome Break"
        ]
      },
      "US": {
        name: "United States",
        brands: [
          "Shell", "Chevron", "Texaco", "Exxon", "Mobil", "BP",
          "Citgo", "Sunoco", "Marathon", "Speedway", "Valero", "ARCO",
          "Circle K", "Casey's", "QuikTrip", "Wawa", "Sheetz", "Kroger",
          "Costco", "Sam's Club", "Murphy USA", "Love's", "Pilot", "Flying J",
          "Sinclair", "Conoco", "Phillips 66", "Gulf", "76", "Holiday",
          "Kwik Trip", "Buc-ee's", "RaceTrac", "Maverik", "Cumberland Farms", "7-Eleven",
          "Amoco"
        ]
      },
      "VN": {
        name: "Vietnam",
        brands: [
          "Petrolimex", "PVOIL", "Shell", "TotalEnergies", "Petronas", "Saigon Petro"
        ]
      }
    },
    brands: [
        "Shell", "BP", "Esso", "Chevron", "Mobil", "Exxon",
        "Circle K", "TotalEnergies", "中国石化", "ENEOS", "Repsol", "Indian Oil",
        "Total", "Pemex", "Sunoco", "Marathon", "Ipiranga", "Speedway",
        "Eni", "Valero", "Q8", "Pertamina", "BR", "7-Eleven",
        "Лукойл", "IP", "Texaco", "中国石油", "Citgo", "Orlen",
        "Avia", "Petron", "Hindustan Petroleum", "Aral", "Роснефть", "Bharat Petroleum",
        "Caltex", "Intermarché", "YPF", "Tamoil", "Bandera Blanca", "Газпромнефть",
        "Moeve", "Petro-Canada", "Casey's General Store", "MOL", "Gulf", "Phillips 66",
        "Puma", "Arco", "Engen", "Galp", "エネオス", "Ampol",
        "Carrefour", "Api-Ip", "Lukoil", "Agip Eni", "EKO", "Petrol Ofisi",
        "Conoco", "Sinclair", "Naftal", "Petronas", "QuikTrip", "台灣中油",
        "OMV", "Opet", "JET", "Murphy USA", "St1", "Petrolimex",
        "Татнефть", "出光", "Kroger", "Wawa", "コスモ", "ป.ต.ท.",
        "OK", "Love's", "apollostation", "E.Leclerc", "Sheetz", "Neste",
        "Kwik Trip", "Белоруснефть", "Terpel", "Axion", "Rompetrol", "PT",
        "Cenex", "Ukrnafta", "Astron Energy", "บางจาก", "Ultramar", "Petrobras",
        "Maverik", "Irving", "Petrom", "Teboil", "Copec", "Uno-X",
        "Avin", "Башнефть", "ΕΛΙΝΟΙΛ", "PTT", "Primax", "Pilot",
        "bft", "Esso Express", "Tesco", "Revoil", "Total Erg", "Aegean",
        "RaceTrac", "Agip", "PDV", "UPG", "OKQ8", "پاکستان اسٹیٹ آئل",
        "INA", "Pompe Bianche", "ABC", "ОККО", "Sam's Club", "Moya",
        "Q8 Easy", "Preem", "United", "SEAOIL", "Liberty", "star",
        "Walmart", "Costco", "Ingo", "Cumberland Farms", "Enilive", "현대오일뱅크",
        "Federated Co-operatives", "WOG", "Super U", "OIL!", "Sasol", "Shell Express",
        "TinQ", "Cupet", "Ale", "Total Access", "HEM", "Asda",
        "Oxxo", "JA", "BHPetrol", "Elan", "Qazaq Oil", "Phoenix",
        "Morrisons", "Système U", "شل", "Auchan", "Aytemiz", "Rubis",
        "Holiday", "Goil", "Delta", "Sainsbury's", "Alon", "НИС Петрол",
        "Safeway", "Amic", "Oilibya", "Amoco", "Nayara", "ANCAP",
        "Agrola", "Costco Gasoline", "Royal Farms", "Carrefour Market", "Петрол", "Flying V",
        "SOCAR", "Uno", "シェル", "Canadian Tire", "Slovnaft", "YX",
        "Prio", "昭和シェル", "Ceypetco", "Murphy Express", "Plenergy", "أدنوك",
        "Flying J", "H-E-B", "БРСМ-Нафта", "Pacific Pride", "PV Oil", "Ballenoil",
        "Meijer", "ТАИФ-НК", "GS칼텍스", "Migrol", "G500", "Applegreen",
        "Stewart's", "Qstar", "เชลล์", "Disa", "Maxol", "SK주유소",
        "Top", "ΕΤΕΚΑ", "IDEMITSU", "Essar", "EuroOil", "Turmöl",
        "Pioneer", "ALDREES", "Petronor", "Cepsa", "Freie Tankstelle", "GetGo",
        "Tango", "ホクレン", "Husky", "Europam", "Türkiye Petrolleri", "IPT",
        "شیل", "Metro Petroleum", "Alpet", "Petroprix", "Turkey Hill", "Copetrol",
        "RaceWay", "Газпром Нефть", "Argos", "Kum & Go", "Indian Oil Petrol Pump", "PetroPerú",
        "Vito", "Driv", "HP", "Viada", "Raiffeisen", "Westfalen",
        "Газпром", "Thorntons", "S-Oil", "Clark", "Fas Gas", "Retitalia",
        "SILKOIL", "COSMO", "Star Oil", "Alves Bandeira", "طوطال", "ΑΠ",
        "AVIA XPress", "Sinooil", "中国海油", "Kwik Fill", "ADNOC", "BJ's Wholesale Club",
        "Metano", "გალფი", "Coop", "Avanti", "キグナス石油", "Hy-Vee Gas",
        "AS 24", "Murco", "Сургутнефтегаз", "DATS 24", "Tela", "Giap",
        "TotalEnergies Express", "פז", "Carrefour Contact", "اينوك", "Atem", "ساسكو",
        "Classic", "E. Leclerc", "F24", "أفريقيا", "Benzina", "Gull",
        "JA-SS", "SB Tank", "ННК", "Gabriëls", "Hoyer", "RodOil",
        "United Dairy Farmers", "Biomax", "CEFCO", "Jetti", "tankpool24", "Tanka",
        "Kwik Star", "Dapsa", "Petro", "ENEOS EneJet", "Кнез Петрол", "台塑石油",
        "Agil", "IRBIS", "Medco", "G.A.S.", "Go'on", "Loaf 'N Jug",
        "din-X", "Mapco", "OTR", "Q1", "דלק", "Gazprom",
        "Netto", "Гелиос", "Fred Meyer", "Макпетрол", "სოკარი", "Crevier",
        "Sol", "סונול", "أويليبيا", "Costantin", "Dyneff", "Ruedi Rüssel",
        "KAOIL", "Sprint", "Keropetrol", "Pecsa", "الدريس", "Olerex",
        "Sunpet", "Virši", "Petroecuador", "عجيل", "Alexela", "Kwik Shop",
        "Нефтьмагистраль", "Beyfin", "コスモ石油", "Moil", "QuickChek", "JETOIL",
        "Refinor", "Oil", "Kangaroo Express", "ვისოლ", "Couche-Tard", "Hofer Diskont",
        "NP", "ТНК", "CYCLON", "Maes", "N1", "npd",
        "Sonic", "Afriquia أفريقيا", "Giant", "ED", "TA", "Α.Π.",
        "San Marco Petroli", "CPS", "Paz", "Kastrati", "ปตท.", "Petrolina",
        "דור אלון", "Diamond Shamrock", "Genol", "JIO BP", "Tempo", "Harnois",
        "MacEwen", "Rutter's", "全國加油站", "Centex", "OLA Energy", "SEO",
        "termo", "King Soopers", "Sonol", "Station U", "Winxo", "Aramco",
        "Charrua", "Delek", "Ego", "Lanka IOC", "Huck's Food & Fuel", "Orkan",
        "Petrosol", "Emarat", "เอสโซ่", "ქონექთი", "Inver", "PyS",
        "Tamoil express", "uSmile 昆仑好客", "Weigel's", "BEBECO", "Krist", "Oro Negro",
        "TotalErg", "ОПТИ", "Emo", "Energas", "Carroll", "Crodux",
        "EG On the Move", "Petrobrás", "Reliance", "Stop & Shop", "რომპეტროლი", "延长壳牌",
        "Bandeira Branca", "Challenge", "BonÀrea", "Sonangol", "UFA", "Afriquia",
        "Agla", "Domo", "Pacific", "Unioil", "Ֆլեշ", "Dor Alon",
        "K-Pet", "Petro Seven", "AN Energéticos", "Waitomo", "ლუკოილი", "Loro",
        "Ingles Gas Express", "Lake Oil", "Ziz", "Freitas;Galp", "SOLATO", "Allied Petroleum",
        "Buc-ee's", "Enerpetroli", "Haan", "Valcarce", "XTR", "H2 Mobility",
        "Kadoil", "Kobil", "OK express", "Galana", "MRS", "Petro-T",
        "Petromil", "Smith's", "Byrne Dairy", "Frimps", "Gapco", "Global",
        "ONE9", "نفط", "Berkman", "Orlen express", "Sokimex", "Crown",
        "Globus", "GoMart", "USA Gasoline", "Vega Carburanti", "Helios", "Wesco",
        "ΑΡΓΩ", "УКР-ПЕТРОЛЬ", "Alcampo", "Equador", "Road Ranger", "YPFB",
        "Fieten Olie", "Jovena", "Lotos", "Tesoro", "Tops", "НК Альянс",
        "Enmarket", "Go", "Jurki", "SK", "АЗС", "BVS",
        "Holiday Oil", "ТПК ГАЗ", "بتروم", "ゼネラル", "오일뱅크", "BP express",
        "Harvest Energy", "Independant", "ÓB", "エッソ", "Api", "Ecomaxx",
        "Enercoop", "Markant", "Motto", "Oilcom", "Pure", "Tirex Petrol",
        "延长石油", "Eroski", "Fastrac", "LPG Norge", "National", "Solo",
        "Bangchak", "CHIPO", "EXFIS", "Nordoel", "Power", "Sarni Oil",
        "Aquila", "Gasum", "Gazel", "GNP", "IGL", "Oscar",
        "Pace", "Toil", "Bliska", "High's", "KLO", "Marshal",
        "Pieprzyk", "Sinopec", "КазМунайГаз", "Укрнафта", "中油碧辟", "Aloha Petroleum",
        "Carenex", "Erg", "Hypco", "Meroil", "Meru", "Nasona",
        "Spinx", "Total Contact", "Մաքս օիլ", "Asda Express", "Gas Plus", "PAK'nSAVE Fuel",
        "Quik Stop", "Маркет", "Best", "METRO", "UzbekNefteGaz", "Газпромнефть АЗС",
        "КНП", "壳牌", "OZ Energia", "SP", "Terminal Oil", "Weis",
        "Esclatoil", "Flash", "Hess", "StarOil", "中國石化 Sinopec", "25 часов",
        "Petrox", "Ten", "エネオス エネジェット", "Azpetrol", "Cleanfuel", "Conad",
        "Ewa", "Rotten Robbie", "Sakko", "Sia Fuel", "Top Oil", "中化石油",
        "Ala Carburanti", "Automat1", "Baltic Petroleum", "DALIOIL", "FAST STOP", "Indipendente",
        "Mirabito", "Naturgy", "Prim", "Robin Oil", "Stinson", "VIVO",
        "Woqod", "А-100", "АГНКС Метан", "Allied", "Art Petrol", "Co-op",
        "Delta Sonic", "Kaufland", "KYGNUS", "Pingo Doce;BP", "PMO", "Tank Ono",
        "პორტალი", "DK", "EcoOil", "Gaspe;Galp", "KOOL", "Petro Gazz",
        "RePhil", "Tom Thumb", "Uno Fuel", "Wardieh", "AS24", "Casey's",
        "Euro Petrol", "Gega Oil", "Glory Oil", "Hele", "IES", "Jo Petrol",
        "KM - PRONA", "Nobile Oil", "Olkop", "SuperTank", "ZG Raiffeisen", "АГЗС",
        "AL RAHILA", "Beroil", "Buraq Oil", "Formula", "Gasenergy", "Iberdoex",
        "Manaseer", "SK엔크린", "Tanken", "ОКТА", "Ala", "Energy",
        "Gasexpress", "Kerotris", "Kuster Energy", "Vega", "AL Prime Energy", "Boxter",
        "Camel Oil", "Certa", "Eos", "Global Oil", "Oryx", "RAN",
        "RealK", "Sahel", "SPBU Pertamina", "Watis", "مدكو", "Afriquia افريقيا",
        "Atlantsolía", "Atlântica", "Branca", "Calpam", "Hyundai Oilbank", "Oil Italia",
        "Oktan", "Oxxo Gas", "Petrol Company", "Petronan", "TanQyou", "TNO",
        "ZEN", "Аурика", "استار أويل", "Coral", "Greenline", "Indian Oil Corporation",
        "Innogy", "Lagerhaus", "LPG", "Petrocomercial", "Славнефть", "Air Liquide",
        "Avantage 7", "BayWa", "Canco", "Filoil", "Five", "HPCL",
        "InsaOil", "LSFC", "Petrol Gamma", "Rendichicas", "Score", "Sommese Petroli",
        "Swift", "Tanker", "VP Racing Fuels", "Zeuss", "Балтнефть", "إي بي تي",
        "شركة بترومين", "وردية", "中国国际能源", "Amber", "Avantage7", "Aygaz",
        "Certified", "Friendly Express", "IDS", "Integral", "Isola Gas", "KM-Prona",
        "Masgas", "Nouria", "PM", "Sepa", "Simonetti Petroli", "Union 76",
        "Газойл", "Кобарт", "Петровис", "ПРАЙМ", "محطة وقود", "Eurobit",
        "Family Express", "Hidrosina", "Huzar", "Indraprastha Gas Limited", "Noaloil", "Parallel",
        "Rede Energia", "Socogas", "Susco", "T-Express", "AP", "Camer",
        "Ecopetróleo", "ENOC", "Flyers", "GM Oil", "Greenpoint", "Icm",
        "Maxsul", "McKeown", "Olís", "Petrol Pump", "Petropar", "Potencial",
        "RAN Oil", "Spar", "Бенита", "لتر", "เวิลด์แก๊ส", "Agri Go Fuel",
        "Akron", "Alinco Oil", "Clean Energy", "Corlay", "Easygas", "Firezone",
        "Green Oil", "Isla", "Lukoil Express", "Match", "MAXEN", "Oman Oil",
        "P&S", "Quattro Petroli", "RefiPampa", "Stripes", "КЛО", "Круиз",
        "Amstar", "Apex", "Astro", "Attock", "Auto Júlio;Galp", "B&R",
        "Bouasavanh Power", "BR;Petrobras", "Clean Fuel", "Food 4 Less", "Gleaner", "GS energie",
        "IOC", "KMOIL", "M. Petrol", "Makro", "PCAN", "Pearl Energy",
        "Petromin Oils", "Repostar", "Sapp Bros.", "Sp Energia Siciliana", "TAM Autohof", "TATNEFT",
        "Teco", "TruckEasy", "Ultra Top Fuel", "الخنيني", "Autonetoil", "BDMED",
        "Bharath Petroleum", "Bunker Oil", "Campus Oil", "Carburantes ASC", "Cereales Teruel", "Coop Pronto",
        "Energyca", "Fiamma 2000", "IOCL", "MITSUI", "Nieves", "Propagas",
        "team", "The Co-operative", "Trønder Oil", "丸紅エネルギー", "Agapet", "Al Maha",
        "Astron", "ButanGas", "Credigas", "DIS-CAR", "E1", "Economy",
        "Edra Oil", "Engie", "GS", "JoPetrol", "Kralupol", "Miletić komerc",
        "Morava gas", "Petromiralles", "Royal Petrol", "SK에너지", "Statoil", "T-Oil",
        "Tank S", "Taçi Oil", "TomThumb", "Tradex", "Движение", "كورال",
        "7Sette", "Aegis", "Aspro", "Bertelli Carburanti", "Dibrape", "Gasso",
        "GP", "Haltbakk Express", "Idaza", "KNPC", "Llano Petrol", "Lotos Optima",
        "Omanoil", "Petrolrios", "TAS", "Total Energies", "Verbio", "Vons",
        "中國石油 PetroChina", "粤运能源", "Acton1Q", "Agira", "Americanoil", "Amic Energy",
        "BPCL", "Brio", "Cash Oil", "Centro Calor", "Champion", "CMH",
        "Dill's", "Eco Petrol", "G&V", "Gestroil", "GT24", "Harmons",
        "iFuel", "IOR", "L S F C", "Mogas", "NomadOil", "Octano",
        "Petrobahia", "Petromax", "Pumangol", "Red Petroleum", "Sadash", "Sigma",
        "SPBU", "SPC", "TFuel", "Topaz", "Van Raak", "Wico Combustibles",
        "Новатэк", "Паралель", "ეკოპეტროლი", "AF Petroli", "Alfa", "BuraqOil",
        "CAP", "Effo", "Eida", "ES Carburantes", "Haan Express", "Jovenna",
        "Local", "Nativa", "NH-OIL", "NOC", "Power Fill", "RD Petroleum",
        "Shamrock", "SIM", "SNK Fuels", "Tgas", "True Zero", "ნეოგაზი",
        "山隆加油站", "Aire C", "Benza", "CFN", "Conex", "Cypetco",
        "DMB petrol oil", "Family Energy", "Farruco", "Fraga Oil", "Fulli", "GAIL",
        "Genex", "GoLo", "GS Caltex", "Haffner's", "HEPA", "Interpetrol",
        "Jio-BP", "La Gas", "M1", "Mega Saver", "Megapetro", "Mini Prix",
        "MT", "Paquet", "Partner Neft", "Petro 7", "Peut", "Puma Energy",
        "Pétro Ivoire", "Saigon Petro", "Spirit", "Transoil", "Unity Oil", "Татнафта",
        "Օրանժ", "شركة الشرارة للخدمات النفطية", "يونايتد", "สยามแก๊ส", "中国航油", "Autotrans",
        "B+", "Benab Oil", "Byco", "Carbugal", "Castrol", "DCB Energy",
        "Ecos", "Elenger", "Emsi", "Euroil", "G.A.S. Petroleum", "Gastop",
        "GATE", "GreatGas", "Halma", "HAWA", "Interspeed", "JL Clean Fuel",
        "Jubin", "L H R", "La Station U", "Magn", "Major", "National Petroleum",
        "Nestro", "Next", "North Atlantic", "Oando", "Ola", "Petrobas",
        "Petroda", "PetroGabon", "Petrolis", "Petrosur", "Snel Tank", "Space Age",
        "Stels", "Stewart's Shops", "SÅIFA", "Taurus", "Thames", "Unipet",
        "VDV", "Veliaj Petrol", "Vibe", "Élan", "РТК", "Топлайн",
        "モービル", "三菱商事エネルギー", "Allsup's", "Aris", "ATAN", "AVIA Truck",
        "Bxpress", "Coil", "Coomulpinort", "Crab", "Dillons", "Dourogás",
        "EP", "Fina", "Firmin", "Food City", "Free1 GAS", "Freedom Fuels",
        "Full Gas", "Fusion", "Golubović petrol", "GT Oil", "Inland", "J Oil",
        "Kostner", "Krooning", "Latvijas Propāna Gāze", "Luke", "Menor Preço", "Miniprix",
        "Mipec", "Misr Petroleum", "Pegas", "Petro7", "Petron Gasul", "Pinoil",
        "Platinium Oil", "Plus", "Redpetroil", "TankEasy", "Todogas", "Xtra Fuels",
        "Zuva", "Веста", "Змей Горыныч", "Укртатнафта", "أرامكو", "中国燃气",
        "Access", "ACI", "AKR", "AL SHARARA", "Audi AG", "Autofood",
        "Beneco", "BHP", "Bogoni", "Bonett", "Brío", "Carlos Baltazar",
        "Centrum", "Cobil", "CP", "Dislub", "Eastern Petroleum", "ecostop",
        "Elton", "Fast Fuel", "Fleet Farm", "Gep carburanti", "Getty", "HAM",
        "Harris Teeter", "Hindusthan Petroleum", "Hunsgas", "IndianOil", "Inov", "Intermarche",
        "KryoGas", "Lake", "Larco", "LEO", "LP", "Moro",
        "MTB", "Naftal نفطال", "NNPC", "Norpetrol", "OG Clean Fuels", "Oula",
        "PAMPetrol", "PDV Sur", "Petrolríos", "Petromoc", "Pfennings", "PKN Orlen",
        "Pollet", "Qik-n-EZ", "Quest", "SACED", "Silver", "Smaf",
        "Smartfuels", "Star Petroleum", "Supernova", "Taxi petrol", "TSV", "Vento",
        "Wit", "Нефтика", "Октан", "Сибнефть", "СНП", "الشرارة",
        "广西交投", "A1", "Alas", "Allguth", "American Gasoline", "Barcos & Rodados",
        "Barcos y Rodados", "BIG", "Bishkek Petroleum", "Blu Energy", "Boss", "Brent Oil",
        "Budget Petrol", "Calgary Co-op", "Cancellieri Carburanti", "Centrum Fuel", "Ciapetro", "Coastal",
        "Conoco Phillips", "Daki petrol", "Diesel", "Don Arturo", "Elda", "ELO",
        "Enacol", "Energy Rete", "Exoil", "Falcon", "Fastrip", "Fordonsgas",
        "HCG", "IBP", "Jio", "Kontakt", "KTC", "MBT",
        "Menga Petroli", "MNGL", "My Gas", "Nestro Petrol", "nomnom", "Orange",
        "Patriot Gasoline", "Petroci", "Petrofib", "PetrolPicena", "Philips 66", "Premium 7",
        "Propel", "Pétroci", "Randalls", "Renault", "Rhasa", "Roth Energie",
        "SGC", "SK Energy", "SNG", "STS Petro", "Sun Oil", "Terrible's",
        "TES", "Tomegas", "Tropigas", "Vansevenant", "Vissers", "Vlars",
        "Zema", "Α.Π", "Газэнергосеть Газпром", "Киришиавтосервис", "ҚазМұнайГаз", "الراحلة",
        "تام أويل", "شركة الراحلة للخدمات النفطية", "نفظ عمان", "გამა", "7 Kıta", "A P",
        "AAFES", "Agrisal", "Arento", "Atlantica", "AVEX", "B-Petrol",
        "bi1", "Brookshire Brothers", "CCM", "CPC", "Crosby's", "Diskont",
        "DST", "ECOFUEL", "Elf", "Ernesto Rondini", "Etzelpark", "Evolution",
        "Extra", "Feixas Aulet", "Fil Oil", "Fuel Express", "Fullok", "Galaxi",
        "Gas Sultana", "Gasolwin", "Generic", "Global Gas", "Glusco", "Go Gas",
        "GPL", "Grosar", "GS칼택스", "GT", "GUI;Galp", "Guyoil",
        "H-E-B Fuel", "HD현대오일뱅크", "Honsel", "Hubrol", "Hyper U", "IDC",
        "Iezzo", "Indane Oil", "Islands Petroleum", "Iwatani", "Kwik Serv", "L P",
        "LaGas", "Latvijas Nafta", "Laugfs Petroleum", "Lubridão;Galp", "MEDOIL", "MLC",
        "Mobil Petrol", "Mobile", "Myoil", "NAFCOM", "Ochman", "Octa+",
        "Oiland", "Oljeshejkerna Johnsson", "Ortegal Oil", "PDVSA", "Petrocash", "Petrocity",
        "Petroil", "Petroleum", "Petromar", "Petromóvil", "PetroTrade", "PT Pertamina",
        "Quarles", "Rebel", "Red Energy", "Refuel", "Rumpold", "Rusoil",
        "Saurida", "SBC", "SP Combustíveis", "Spurt", "Swing", "Tifon",
        "tnk", "Trebol", "Trivengas", "U Express", "U.GO", "US Gas",
        "VM Petroleum", "VOMS", "VP Racing", "Watkem", "Western Petroleum", "Yaad",
        "Атан", "ДТК", "Нефтехимпром", "НТК", "СибОйл", "Укравтогаз",
        "Экойл", "Տիտան", "מיקה", "توتال", "پمپ بنزین", "ვისოლი",
        "コストコ ガスステーション", "中油", "알뜰주유소", "Admiral", "Almex petrol", "Amigo",
        "ANP", "AP Oil", "Ap Stazioni di Servizio", "Atlas Fuel", "Auto Gaz", "Bapco",
        "Bavaria Petrol", "BC", "Bharat Petrolium", "Bilisten", "Biopetrol", "Blanco Petroli",
        "Bonus", "Bpet", "Börjes", "Campus", "City Market", "CNG",
        "Combustia", "Compass", "Conoil", "Drummond's Gas", "Dyskont Paliwowy", "Eco Fuel",
        "Economysrl", "EcoPetroleo", "EDK", "Enhance", "ENVI", "ETEKA",
        "EVF", "EX-OIL", "Excel", "Express", "Freedom", "Fuel way",
        "Fulgoroil", "G&B Fuels", "Gas Express", "GasAuto", "Gazz", "GGroup",
        "Hascol", "Hass", "Hergol", "Highland", "Horizon", "Inland Petroleum",
        "Italiana Carburanti", "Jozita", "Knapphus", "Knauber Bio-LNG", "MacMarchettiCarburanti", "Marathon Petroleum",
        "Maverick", "Maxoil", "McClure Oil", "MIF Petrol", "MotoMart", "Namcor",
        "Nepal Oil Corporation", "OIL ONE", "Oilprix", "Opel", "Ouro Negro;Galp", "Pergas",
        "Petrem", "Petro Canada", "Petrofa", "Petrol & Go", "Petrovales", "Petrovia",
        "Petroworld", "PLP", "Power Fuel", "Ratti", "RDP", "Roth",
        "RP", "RStar", "Sacom", "Santa Lúcia", "Sem Bandeira", "Servicentro",
        "Short Stop", "Smartgas", "Soil", "Soriana", "Spoint", "STABEX",
        "Supeco", "T-Energy", "Tamic Energy", "Tiber", "Tuacar;Repsol", "U-GO",
        "Unicorn", "USA Fuel", "Valdi", "Velox", "VMF Energia;Galp", "Voy",
        "Wasbruk", "Welcome Break", "ΕΚΟ", "Аветра", "Калина Ойл", "КрайсНефть",
        "Ликом", "Маршал", "Прогресс", "Профит", "ПТК", "Ростнефть",
        "Саханефтегазсбыт", "Сентоза Ойл", "ТНТ", "ТТК", "شركة خدمات الطرق السريعة", "هيبكو",
        "福懋加油站", "농협", "1st Stop", "Aegis Logistics Ltd.", "Alauša", "Alltank",
        "Amazônia Petróleo", "AmeriGas", "Aneu Oil", "APCO", "Assam Oil", "Atenoil",
        "Autoil", "AVA", "Azzalini Energie", "B P", "Baltica", "Baril",
        "BBA", "Beacon & Bridge Market", "Bharat Petrol", "Bike Fuel", "Bn Petroli", "Bolv-Oil",
        "Catria Energy", "Cleantech", "Coarval", "Country Fair", "CRS", "Delta Energy",
        "Deoil", "Dill S", "Eco Oil", "Ecobrent", "Econoil", "ECOP",
        "EH24", "Eleron", "Ellan Vannin Fuels", "Energopetrol", "Enex", "EPPCO",
        "Estuary Fuel", "Etylin", "Evolution Oil", "F1", "Family Fare", "Flash Foods",
        "Florea Oil", "Fry's", "Fuel Station", "G20", "Gacosur", "Galaxy 88",
        "Gas Ideal", "Gaspetro", "Gaveg", "Green Petroleum", "Grupa Pieprzyk", "Harps",
        "Hemegas", "HERM", "Hindustan Petroleum Corporation Limited", "Hindustan Petrolium", "IPlanet", "IQ",
        "Itala Petroli", "Joiss", "L M P", "Lake Petroleum", "Lalipco", "LMP",
        "LOGO", "Long", "Lowes", "Mac's", "Max Fuel", "MaxiFuel",
        "Metanauto Group", "Metro Oil", "MFA Oil", "Migrolino", "Minnoco", "ML",
        "Moc Jakość Zysk", "Montes Norte Energéticos", "Moove Oil", "Mr. Wash", "Mustang", "Mystik",
        "Másoil", "Natural Gas", "OK energie", "Orange Fuel", "Oroil", "OYRSA",
        "P V Oil", "PAP", "Paroy", "PB", "Perin", "Petroblue",
        "Petrogo", "PetroLao", "Pit Stop", "Recheio;BP", "Red Oil", "Reliance Jio",
        "Rhodes", "Rix", "RO", "Ruff", "S&G", "S.Oil",
        "Setta", "Seydak", "Shelf", "SKI", "Smile 速邁樂", "Sonerco",
        "Station Service NAFTAL محطة الوقود نفطال", "Straujupīte", "Super Petroleum", "SVP", "T-Energy express", "TAF",
        "Tamic", "Tankpoint", "Telenergy", "Tesco Extra", "The Store", "Ultra",
        "United Company", "VALIN", "Vanti", "Vinko Pétroleum", "Walther", "Yesway",
        "Zannoni", "ZX", "Альянс", "Баррель", "Заправка", "Красноярскнефтепродукт",
        "ЛТК", "Метан", "Нефтек", "Нягань-Газ", "Татнефтепродукт", "Терминалнефтегаз",
        "ТрансАЗС", "Трансбункер", "Шунхлай", "キグナス", "三菱商事石油", "冠德石油",
        "北投能源", "华润燃气", "南光石油 Nam Kwong", "台糖", "Adi Gaz", "Admore",
        "Al-Manaseer", "Albertsons", "Alfa Trade", "Aliara Energía", "Alltown Fresh", "Alê",
        "Amaco", "Andamur", "Atlantic Oil", "Atlântica Combustíveis", "Auto Gas", "Autogas",
        "Benzoil", "BIP", "BK", "Blanko Oil", "BMÖ", "Boterm",
        "BR Petrobras", "Bremen", "British Petroleum", "Buffon", "Burk", "BVD",
        "Cepetco", "Cheveron", "City Oil", "Co-operative En Route", "Combustibles Canarios", "Compasa",
        "Comptoir Énergie", "Corona", "CPHM", "Cumberland", "D A F I", "D'Amico",
        "Deltin", "Disk", "Dizol", "Dollar General", "Eco", "Elegant Fuel",
        "Energon", "Essence détaillant", "EuroTruck", "Everfuel", "ExxonMobil", "F. Leitner",
        "Falcon Fuel", "FAS Fuel", "Federal", "Felta", "Fip", "Flex",
        "Formosa", "Fox", "Fuel 4", "Fuel Hub", "Gasco", "Gasprocar",
        "Gaz", "GLP", "Golden Gate", "Granasol", "Grazi Petroli", "GS 칼텍스",
        "Hazar", "Hessol", "Hil-Gaz", "HSC", "Indraprastha Gas", "Intermarché Contact",
        "International Diesel Service", "Irving Oil", "Italmare", "İpragaz", "JA SS", "Jade Blue",
        "Jaencoop Energy", "JOMO", "Just Fuel", "Keupers", "L.S.F.C.", "La Estrella de Qatar",
        "Lake Energies", "LaRocca Petroli", "Lassus Handy Dandy", "Latina", "Lesja Innkjøpslag", "LIQUIND",
        "M3 Energy", "Mahanagar Gas", "Marathon Gas", "MBX", "Metan", "Metta",
        "MFA", "MH24", "Midland", "Milangaz", "Mime", "Mipecorp",
        "Mixpol", "Mobil Synergy", "Moscardó", "Mr.Gas Ltd", "MRPL", "Murphy",
        "Müller", "Mądel", "N3", "Naftë", "Natgas", "Nature Energy",
        "navi", "Navy Exchange", "Nayara Energy", "Neste Truck", "New Energy", "Nuraiya",
        "Nuroil", "Oasis", "Océano", "Oil Congo", "Oil Discount", "Oil Energy",
        "Oil4Wales", "Oljeleverandøren", "OMW", "Orient Fuel", "Orion", "OTAM",
        "P T", "Pacific Petroleum", "Paliwa BAQ", "Par Mar Stores", "Parkoil", "Penrol",
        "Perrys", "Petrin", "Petro Baraka", "Petro Ivoire", "Petro Trade", "Petro Valles",
        "Petrobras BR", "Petrochaco", "Petrol Station", "Petrolnafta", "Petromin", "Petromovil",
        "Petroserra", "PETROSINA", "Petrostar", "Pink", "Polargas", "Postaços",
        "Power Oil", "Pride", "Pronar", "Proxi", "Prycegas", "PS",
        "PSO", "PVOil", "Rejaile", "Rex", "RiA", "Rio Branco",
        "RM petrol", "Rudi Rüssel", "Salavat", "Sea Oil", "Servifácil", "Sete Estrelas",
        "Setee", "Shell Oil", "Sheriff", "Shiptech", "Smart", "Sobeys",
        "Som/Omv", "Somayaf", "Sonacop", "Soni Gas", "Speedy Stop", "Stang",
        "Stateta", "Station Oryx", "Station Service", "Sunix", "Super Save", "Super Save Gas",
        "Taoil", "Tapuz", "Tara Oil", "Teboil D", "Terminal", "Texaco Xpress",
        "Tokico", "Trek", "Triangle", "Trussardi Petroli", "Trébol", "TXB",
        "UK", "United Oil", "Uniwar", "V-Gas", "V-Markt", "Voegtlin-Meyer",
        "Wataneya Petroleum", "Win", "Wiro", "Ypiranga", "Zevron", "Şahh",
        "Α.Π,", "ελίν", "Аско", "Интеройл", "Компания 2000", "Мосавтогаз",
        "МТ", "НТС", "ОРТК", "Псковнефтепродукт", "Регион24", "РСК",
        "ТНБ", "ТранcАЗС", "ТЭС Петролиум", "Уфимнефть", "Экотек", "Юкон",
        "محطة", "نفط عمان", "نفطال", "وطنية", "昭和シェル石油", "翔孚石化",
        "龙都石化", "농협주유소", "100 Bandeira", "24/7 Travel Store", "2М", "3MG",
        "8 à Huit", "AB FAST CHARGING", "AFD", "Air BP", "Aki Lovac petrol", "Alex-Dora",
        "Alfa gas", "Almy", "Alon USA", "Alpin Oil", "American", "Aquila Energie",
        "Aralar", "Astarte", "Atlantic", "Atras Montalti", "AutoLPGas", "Axxion",
        "Azoria", "B Oil", "Baja", "Baratoil", "Bemol", "Benzo",
        "Benzol", "BG Petroleum", "Big Bon", "Big Y Express", "Biofuel Express", "Blanca",
        "Blessing", "BNP", "BOC", "Bohol Petrofuel", "Bolv Oil", "Boromir",
        "Bousavanh Power", "BR Distribuidora", "Braka Oil", "Brasil Petro", "Break Time", "Brent",
        "Brookshire's", "Brétéché", "Bumble V", "Buran Energy", "BVM", "CADO",
        "CAMOCO", "Canary Oil", "Carbogaz", "carburanti discount", "Caroil", "Carrasquinho & Filhos",
        "Carrefour Express", "Carrs", "Centra", "Chillout", "Chimoil", "Ciel Petrol",
        "Clyan", "CMG", "CNG Fuels", "Colabit", "Columbia Fuels", "Combugas",
        "Common Cents", "ConocoPhillips", "Coop Tankstelle", "Copeg", "Corrib Oil", "Costcutter",
        "Cristoforetti", "Cод монголгрупп", "Dalvik Oil", "Dandy", "Dash In", "Day-Today",
        "DBV", "Delfin", "Deliuvis", "Delta Express", "Dispesur", "DLC",
        "DPP", "Dragon Benz", "DTK", "e-kaasuasemat", "E-Z Mart", "Eagles",
        "Ecoil", "Edeka", "EDO", "ELIN", "enco", "Endeavour",
        "Endesa", "Ener", "Ener-Gi", "Energia Fluida", "Energy Fuels", "Energygas",
        "Eni Station", "ept", "Etoile du Golfe", "Eugas", "Euro 5", "Euskadi Lowcost",
        "Everyday", "Facaz", "famila Tank", "Fast fuel group", "fixme", "FMC",
        "Ford", "Formule 2", "Forte Gaz", "Fortune Bay", "Forza", "free",
        "Fuel Depot", "Fuel from barrels", "Fuel4", "Full Tank", "FullGas", "G&V Truck",
        "Galaxy Oil", "Gas Island", "Gas L.P.", "Gas LP", "Gas N Wash", "GasPro",
        "Gasta", "Gasur", "GBP", "GCH", "Geds", "Gepetrol",
        "GNV", "Grossi", "Grupo Molino y Vueltas", "GSC", "Guapo", "GV Oil",
        "Günstig Tanken", "Hai Linh", "Handy Mart", "Harvest", "Herst", "Hifa Petrol",
        "HM", "HP Petrol", "Hy-Vee", "Iccar", "IGA", "Indane",
        "Inntaler", "Iper Station", "IS", "Istrabenz", "Jet Oil", "Jost",
        "JP", "K9", "Kenol", "Kings", "Kokuwa", "KR",
        "KST Trade", "Kuster Oil", "Kvistija", "Kwik Stop", "L F S C", "Landi",
        "Lassus", "Leader Price", "Leonco", "LHR", "Lim Long", "Love's Alternative Energy",
        "LP Carburanti", "Ludoil", "Luna", "M L", "M-Oil", "M.Petrol",
        "Marchio Minore", "Markowski", "Mars", "Martens", "Martin Oil", "Martin's",
        "Maxx", "McGas", "MCX", "Megasur", "Mesu e Rios", "MG petrol",
        "Mikstol", "Milda", "Minioil", "Mitsubishi", "Mohawk", "Monster Gas",
        "Morey", "Mostek", "Mr Gas", "Mundorf", "Naftaprom", "National Oil",
        "Neptune Oil", "Nešković", "Nikey", "Noel", "Obnova petrol", "Oeltrans",
        "Ohana Fuels", "Oil Tojaga", "OK Truck", "OKKO", "OnCue", "One",
        "Optima", "OQ Value", "Oriba", "Oriba Petroleum", "Orix", "Orosol",
        "Orsan", "Pacific Oil", "Parker's", "Parker's Kitchen", "Pedersen Varmeservice", "Pegaz",
        "Pennzoil", "Pertashop", "Petimex", "Petline", "Petro 28", "Petro 55",
        "Petrobras S/A", "Petrochemia", "Petrocondor", "Petrodom", "Petrofregim", "Petrol Ofici",
        "Petromil Gas", "Petronic", "Petroperu", "Petroplus", "PetroSeven", "Petroval",
        "Petrovaz", "Peugeot", "Phillips", "Piccadilly", "Piccini Fuels", "Pichilau",
        "Piragri", "PO", "Pod Żaglami", "Posto BR", "POSTO COMBUSTIVEL", "Posto Ipiranga",
        "Posto Petrobras", "Posto Primeiro", "Powerfill", "Privat", "PTG", "Pump",
        "Pumpa", "Pure Oil", "Q-star", "Q8 Danmark", "QFC", "Quality Fuels",
        "Quality Plus", "Quickgas", "Ralphs", "Raspaoil", "Red Fox", "Reddy Express",
        "REL", "Reliance Petroleum", "Rendi Chicas", "Restiani", "Rewe", "Riavin",
        "RO OSCAR", "Royal", "RZD", "Sacat", "Sanol", "Sao Mateus",
        "Sara Petroleum", "Save", "SB", "SB-Tank", "Schell", "Serrão",
        "Sertuy", "Servioil", "Sicilpetroli", "Skelleftebränslen", "Small", "Smart Oil",
        "SMP", "Småländska bränslen", "Socrabine", "Sodifa", "Sogel-B", "Somap",
        "Sommese", "Speed Velocity", "SPP CNG", "Stacja Paliw", "Start", "Station Total",
        "Station Totale", "Sunco", "Supermarkt Tankstelle", "SVG", "Swann Oil", "Sweeney Oil",
        "TA Oil", "Termoveneta Srl", "Terpell", "Texas Gas Station", "Texxon", "Thalexim Petro",
        "Thrifty", "Thành phố Oil", "Tiger", "Tirex", "Toma Petroli", "Tomac",
        "Tomza", "TopTank", "TotalEnergies طوطال إنرجيز", "TP", "Tramin", "Transwest Fuels",
        "UK Petroleum", "Unbranded", "Union", "Union Oil", "Uno X", "USA 88",
        "V2", "Vale", "Varta", "Velox Energy", "Vibra Energia", "Victory Fuels",
        "Vintek", "Vissers Energy Express", "Volco", "Vooma", "Voy con Energía", "Waqood",
        "Watania", "Watanya", "West Indies", "Westfalen AG", "Westside", "Yara",
        "ZEV", "ZOG", "ΤΡΙΑΙΝΑ", "Автогаз", "Автотехсервіс", "АЗС сельхозтехники",
        "АЗС-Экспресс", "Алтайская топливная компания", "Ахваз", "БАРС", "Выборгская топливная компания", "Газпром газомоторное топливо",
        "Грифон", "ЕКА", "ЕТК", "ЗАО", "Зара", "ЗСК",
        "Иволга", "Иртышнефтепродукт", "КиТЭК", "Лукоил", "Люксойл", "МТК",
        "Мунай", "Народна", "Ника", "НК Уссури", "ОВИС", "Орион",
        "Пропан", "Русснефть", "Сольвент", "Т~Нефть", "Техно", "ТНПС",
        "ТПК", "Транс Люкс", "УЦГ", "Фактор", "Флагман", "Фортуна плюс",
        "Шериф", "Эксон Ойл", "ЮгНефтеГаз", "Ілант", "ادنوك", "تحت الانشاء",
        "جایگاه CNG", "طوطال إنرجيز", "محطة بترول", "محطة وقود قيد الانشاء", "ميدكو", "وقود",
        "ยูนิคแก๊ส", "ოპტიმა", "イワタニ", "オカモト", "セルフ", "ペトラス",
        "三菱", "三菱商事", "东明石化", "中國石油", "中石化 Sinopec", "丸紅",
        "众诚连锁", "出光昭和シェル", "出光石油", "出光興産", "加德士 Caltex", "加油站",
        "合肥客运", "太康石油", "好市多加油站", "安中石油", "富海能源", "海湾石油",
        "绿能", "100 Marca", "1Stop", "4 Petroli", "A+S", "AB",
        "AB Oil", "Abastible", "Abimerhi", "Accel", "Access-oil", "ACME Markets",
        "Acotral", "Adani", "ADAP", "Adn Petroli", "Aers", "African Petroleum",
        "Afriqua", "AGA", "AGS", "Al Maha petrol station", "AL Prime", "Al-Oula",
        "Albapetróleos", "Albarran", "Alexela Oil", "All American Gas", "Alldis", "Am Petro",
        "AMC", "Amdaway Oil", "American Fuel", "American Natural", "American Oil", "AMG Carburanti",
        "AMI", "ampm", "Apexim AB", "APlus", "Apron", "Apsaga",
        "Arge", "Armorine", "Artus", "Asia Petroleum", "Asko", "Aspen",
        "Atoil", "AUROL", "Auto LPG", "Auto-Gaz", "Autogril", "AvFuel",
        "AXON", "Ayerco", "AYOQSH", "Aytemiz - Karacabey", "AzPetrol \\ Qusar", "Babati Oil",
        "Barath Petroleum", "Basile Petroli", "BATA Ltd", "Bee Fuel", "Bell Oil", "Bellersheim",
        "BellStores", "Bennett's Petroleum", "beq", "Berica Carburanti", "Best Fuel", "Best Oil",
        "Bestoil", "BF Petroleum", "bfs", "Bfuel", "BGW", "bharat",
        "Bharat Petroleum Corporation Limited", "Bianco Fuel", "BiOil", "Blf", "blitz-tank", "Blue Panda",
        "Bobryk", "Bocom", "Bolv", "BombaGás", "botteled fuel", "Bousavannah Power",
        "bpetrol", "BR Petrobrás", "Braka", "Brand", "brand=Federated Co-operatives", "Brzmin petrol",
        "BTN", "Bugallo", "Buktramco", "Burger", "Burmah", "Burt's",
        "Butan Plin", "Byansi Energy", "Bénin Pétro", "Camer Petroleum", "Campoastur", "Campsa Express",
        "Canestrelli Petroli", "Caraf Oil", "Carbucentro", "Carriero Energy", "Casey’s General Store", "CE Station",
        "Celsa", "Cespa", "Champs", "Charmettes", "Checkpoint", "Chemis",
        "Chug Chug Gas and Go", "CIEC", "Circle K Express", "CircleK", "Citigo", "Citroën",
        "CLC", "CleanCar", "CM GROUP ESTACIONES", "Cnergy", "CO-Energy", "Coast Gas",
        "CocciMarket", "Coccinelle", "Coloso", "Comeco", "Comfort Energy", "Commercial Fuel Network",
        "Commercial Fueling Network", "Compass Oleum", "Complejo Santiago", "Confortauto", "Conoco and Phillips 66", "Conserv",
        "Coop;Coop Pronto", "Copercana", "Cosmo Oil", "Costa Carburanti", "CountryMark", "Covesu",
        "D Amico", "Daku Oil", "Dallas", "Dalle petroli", "DAS Neft", "Dawson",
        "DC Energy", "DCO", "Deconinck", "Dees Oil Company, Inc.", "Del Valle", "DELTA PETROLRUM",
        "Dia Negoce", "Diatoms", "Diesel, Gasoline", "Dispetrol", "Distracom", "DKV",
        "DN petrol", "DNP", "Dodge's", "Dom Pedro", "Drako Móvil", "Drive",
        "DS", "Durafuel", "E.ON", "E100", "Eagle", "Eastern",
        "Easy Fuel", "Eco Petróleo", "eco Station", "EcoDrom", "ECSA", "ED-Tankstelle",
        "EddieWorld", "EKO-OIL", "Ektra", "El Cheapo", "El Puente", "El Socorro",
        "Elf Gas India Ltd.", "Ello", "Elo+", "en:Road Ranger", "Enemed", "Energy Carburantes",
        "enerp.", "Enersol", "Enora", "EPL", "Equador Energia", "Equator",
        "ERGO", "Esca", "Esclat", "Estaciones de Servicios Mira", "Estaciones Ecológicas de Servicios", "Estaciones Multiservicio L'Àrea",
        "Estación de servicio", "ester oil", "Estuary", "ETU", "Eureka", "Euro",
        "Euro Oil", "Euro Service", "Eurogás", "Europam S.R.L.", "Euroself", "Evoil",
        "EX 주유소", "Excel Oil", "Express Mart", "Express Petroleum", "Expresso", "Famila",
        "Fan", "Fas Gas Plus", "Fastrak", "Fern", "Ferrellgas", "Fiat",
        "Fiorese Bernardino", "Firm", "Firma ABN", "First Pétroleum", "Fitterer Oil", "Five Guys",
        "Flaga", "FlexFuel", "Flogas", "Foodland", "Foods Co", "Freedom Fuel",
        "frei", "freie", "FSM", "Fuel Central", "Fuel Farm", "Fuel Up",
        "Fuelpar", "FuelSpot", "FuelXpress", "Fulgor Oil", "Fuzion", "Gabriels",
        "Gaffoil", "Gagnon", "Galp Energia", "Gamma Petroli", "Gas 'N Go", "Gas Económico",
        "Gas Oriente", "Gas Tomza", "Gas Wise", "Gasolin", "gasoline", "Gasoline; Diesel",
        "Gasolinera Albarrán", "Gasolinera Pemex", "Gasolinera Quetzal", "Gasoprix", "gastrak", "Gatti",
        "GEG", "Generon", "Ghepardoil", "Gibbs", "Glen Fuels", "GM Fuel",
        "Go Petrol", "Goedert", "Good 2 Go", "Goodstop", "Govin", "Great Oil",
        "Green", "Grifon", "Grupa Pegas", "Grupo AN", "Grupo Delfines", "Grupo Ecopostos",
        "Gruppo API", "Gruppo Gambuti", "Gulf Express", "Gulf Oil", "Gulfstream", "Gustoil",
        "Hafesa Oil", "Haltbakk", "HD", "HDB", "Hebron", "Heinrich Albers OHG",
        "Hexagon", "Hi-Tech Fuel", "HIB", "HIFA", "Highland Fuels", "Hindustan Petrol",
        "Hindustan Petroleum (HP)", "Hindustan Petroluem", "HK Oil", "Holiday Market", "Hope Energy", "Horex",
        "Hot Spot", "HP Petrol Pump", "Hucks", "HY.Waiblingen GmbH & Co. KG", "Hydri", "Hyundai",
        "ICOR", "Ideal", "Imperial", "Independente", "indian oil cooperation", "Indian Oil Corporation Limited",
        "Indian Petrol Pump", "Ingles", "Inpealsa", "Interoil", "InterState Oil", "InteSpeed",
        "IP Matic", "Iper", "IperStarOil", "IperStation", "Ipiranga Petróleo", "Ipranga",
        "Isaris", "IvOil", "Jacomar", "Jadeblue", "JA児湯", "Jelić promet",
        "Jetz", "Jewel-Osco", "Jiffy Mart", "Jiffy Trip", "José Lourenço", "João Serras",
        "Jubin Frères SA", "JUKoil", "JumpStart", "K&S", "Kavin Group", "Keystone",
        "King", "Kirkland", "KKK Turbo", "Klenzi", "KLK", "Knies + Lagotka",
        "Koil", "Konzum", "KPetrom", "KR Fuels", "Krajina Petrol", "Krasniqi",
        "Kuster Olie", "Kwik Sak", "Kwik-Trip", "Laboil", "Land lebt auf", "Lanka",
        "Lanka Filling Station", "Lao State Fuel Company", "Leitner", "Libreco", "Libya Oil", "Lika",
        "Lila Oil", "Linde", "Link geležinkelio", "Lipigas", "Liqvis", "Litro Fuels",
        "LM Energy", "LO Petroleum", "Lodwar Energy", "Logano", "Longo", "Loogman",
        "Lotherol", "Love’s", "Lowes Foods", "LTG", "Lubrialta", "Lusiadagás",
        "Lust", "Luxoil", "Líder", "M & H", "M3", "Mace",
        "MACRO SWISS ENERGY AG", "Manx Petroleum", "Mare Petroli", "Markovići petrol", "Master Gas", "Matuz",
        "Max", "Maxi", "Maximum Fuel", "Maxpetrol", "Mazda", "MBM petrol",
        "MC petroli", "McClure", "McClure's", "Mega Petroleum", "megna", "Menga",
        "Mengin", "Metco", "MHT", "Micka Oil", "Mickey's", "Midwest",
        "Minera", "Minol", "Miraco", "MKT", "MM Petrol", "Mobil Mart",
        "MobilPetrol", "Monoprix", "Montaner et Fils", "Moove", "Morris Oil", "Morrisons Daily",
        "MPS", "MT Oil", "Muller", "Mundorf Mineralölhandels GmbH und Co. KG", "Mustankorkea", "My En",
        "MyGas", "MyPetrol", "Mérillat", "Naagamni Oil", "Nayra", "NBL",
        "Neftek", "Nervol", "New World", "Nex", "Ngọc Khánh", "Nicholl",
        "Nicholl Auto 365", "Nieto", "Nike Petrol", "Nipco", "Nisa Local", "Nitro",
        "Nitro Fuel", "Nitrogas", "Nittany Oil", "Niugini Oil", "NNPC Mega Station", "Noble +EV",
        "nom nom", "NonnaIsa Station", "NORD", "Nordic", "Nordöl", "North Atlantic Petroleum",
        "Nutrinor Énergies", "Oil Com", "Oilbank", "Oilco", "Oilibiya", "OJK Oil",
        "OK Q8", "Olco", "Oleofat", "Olá", "On The Fly", "One Step",
        "one1", "OOC", "OPN24", "Oranges Oil Company", "Oriba Petrolium", "Orle Mont-Bud",
        "Oryx Energies", "OZ", "P L P", "P5", "PAD", "Pakistan State Oil",
        "Palmetto", "Pan Ledi", "Panta", "PCH", "Peco", "PEFAN",
        "Pemex ES08976", "PEMEX GOCALVI", "Penguin Fuels", "Petec", "Petrall", "Petro Basto",
        "Petro Big", "Petro España", "Petro Fuels", "PETRO GABON", "petro vietnam", "Petro-Baraka",
        "Petro-Peru", "Petrobay", "Petrobraz", "Petrobrás (BR)", "Petrocar", "Petrochemia Płock",
        "Petrochemia Płock S.A.", "PetroChina", "Petroenergy", "PetroIbérica;Alves Bandeira", "PetroIvoire", "Petrol Asia",
        "Petrol Fuel", "Petrol Maye Qaz \\ Qaraçala", "Petroleos y Servicios", "petroleum oil diesel", "Petrolex", "Petrolitalia",
        "Petrolmenga", "Petromol", "Petronac", "Petros", "Petrotürk", "PetroVariante",
        "Petróleo Ipiranga", "Pieprzyk Moc Jakość Zysk", "Pilot Flying J", "PitPoint", "PJ", "Pludra",
        "Plus+", "PM Pfennings", "Poco Loco", "Polmax", "Pom Bensin Mojongapit", "Pommini",
        "Pompa bianca", "Posto", "Posto Y+", "Power Gas", "Powerzone", "PPC",
        "PPHU D&D", "PPT", "Price", "Prime", "Pro-Car", "PS Energi",
        "PT Power", "PTT NGV", "PTT Station", "Puolustusvoimat", "Purein", "Q8Truck",
        "QKQ8", "Quality", "Quick Stop", "QuickStop", "QuickTrip", "Racer",
        "Racetrack", "Raisa", "Rakelbusch", "Rally", "Ram", "RATIO Tankstelle",
        "Red Car Oil", "Red Petrol", "Red River Co-op", "Rede 7", "Rede D+", "Rede Diamante",
        "Rede Ely", "Rede Gas One", "Rede Maxxi Petrol", "Rede Petrópolis", "Rede Poupança", "Rede S3",
        "Rede Valdemarin", "Reeder's", "Regio Gas Central", "Reliance Petrol", "rhv", "Rich",
        "Richter", "RK", "Roadster", "Robgas", "Rolmasz", "Rolmech",
        "Roth Station", "Route 66", "RP Fuel", "Rumag Energy", "S2", "Saare Kütus",
        "Sabarmati Gas", "Sadcop", "Sahh", "Santoro Petroli", "Sarnek", "SarniOil",
        "Satra", "Savić petrol", "SB Tankstelle", "SC Fuels", "Schindele Handels-GmbH & Co. KG", "Scott",
        "SDPP", "Seapoint", "Selgros", "Seroil Energy", "Seven", "Sewal",
        "SGdujos", "Sheell", "Shell Gasoline;Shell", "Shell Naciones Unidas", "Shell Select", "Shell Station",
        "Shell TruckDiesel", "Shell V-Power", "Silk Oil", "SiLNG", "Simeone Carburanti", "Simond",
        "Sinopec / Esso", "Sinpec", "Sirius K", "SJ", "SK Enclean", "SK 에너지",
        "Skulas", "Sky", "Smart Diesel", "Smart Energy", "SNPC", "Sodigas",
        "SogoEnergy", "Solo Oil", "SOMAPP", "Sonahydroc", "Sonangalp", "Southfuels",
        "Spark", "Speed", "Speedway Express", "Speedy's", "SPL", "SPP",
        "Standard", "Star Energy", "Station Cheick Sall", "Station Djebougou", "Station Elton", "Station GYF",
        "Station Kasse", "Station Kondo", "Station mobile", "station service NAFTAL", "Station Shell", "Station Songho",
        "Station Yara", "STATION-SERVICE", "Stinker", "STS", "Suimasa", "sun",
        "Sunoil", "Super 1 Foods", "Super C", "Super K", "Super Oil", "Super Save Gas Station",
        "Supercarga", "Supol", "Surtidor", "Surya", "Swingby", "Süd-Treibstoff",
        "T T P", "T-Tankstelle", "Taj Petroleum", "Tam Full Service Station", "Tankoil", "Tankpool 24",
        "Tara", "Tas Petroleum", "TatOil", "TE 24/24", "Tecfuel", "Tergia",
        "Terrana", "Tes Petroleum", "Tesco Express", "Texor", "TNÖ", "Top Energy",
        "Top Station", "TopUp", "Torch Energy", "Total Énergie", "TotalEnergies Access", "Transforpel",
        "Transposil", "Trevena", "Tri Bartola", "Turkuaz", "Turmel", "Twins",
        "Tyxon", "Tóng Dạilỳ", "U Go", "UG BP", "Ultra Gas", "Unione Gas Auto",
        "Unique Gas", "United Fuels", "United Gas", "Universal Oil", "Univerzum", "Unoil",
        "Urkioil", "USA", "Utile", "UTS", "UzGazOil", "V-oil",
        "Vai&Vem", "Valexchimp", "Vegas Oil", "Vendée Énergie", "Venta de gasolina", "Ventus",
        "Vetrol Petrol", "Vicasol", "Victory", "Victory Oil", "Virši-A", "Viva",
        "VIVA Fuel", "VNK", "Voom", "VPetrol", "VR Bank Riedlingen-Federsee eG", "VR PLUS",
        "VST", "Vulcan", "Wallace Oil Company", "WAS", "Watt", "Wavaho",
        "WCF", "WDCom", "Westpfahlen", "Woodham Petroleum", "Woqood", "World",
        "World Gas", "Wow!", "X3Energy", "Xfinity", "Xoil", "Yaadman",
        "YBP", "YPC", "Z Gas", "Zeus", "Zoil", "Zoom",
        "«Экогаз»", "ČSAD Hodonín", "Žuća petrol", "ΕΛΙΝ", "Авро", "Автотранс",
        "АГЗС Метан", "АГНКС", "Адмирал", "АЗС старая", "Алроса", "АП",
        "Аскар", "АСС", "Ачинские нефте продукты", "Б-сеть", "Бауыржан АЗС", "Бвлтнефть",
        "Бекар", "Беларуснефть", "БелНефтеГрупп", "Белнефтехим", "Бензоробот", "БНК",
        "Бристоль", "Булунгур газ сервис", "Виста Ойл", "ВиТЭК", "Владимир-ОПТОН", "Восток Газ",
        "Газ", "ГНК", "Горгаз", "Дальнефтепродукт", "Движение-Нефтепродукт", "Держава",
        "Донбай Нефтегаз", "Евро-5", "Евронефть", "Женева", "Импульс", "ИнтрансГаз",
        "Кимовскгазстрой", "КотласНефтеПродукт", "Кыргызмунай", "Линос", "ЛОГАЗ SV", "ЛІК",
        "Магистраль", "МАЗС зоир Ойл Душанбе", "Марченко", "Мгаз", "МОТТО", "Нафтогаз",
        "Нафтоінвест", "Нефтемаркет", "НефтеПродуктСервис", "Новагаз", "Новатек", "Новгороднефтепродукт",
        "ОАО Амурнефтепродукт", "Олви", "ОМНИ", "Орский НПЗ", "Пальмира Трэйдинг", "Партнер Нефть",
        "Подсолнух", "Престиж", "Разгон", "Рачев", "Регионгаз", "РосАзияНефть",
        "Росгаз", "Руснефть", "Русойл", "Руспетрол", "Русь", "С-Мунай",
        "Салават", "Салауат", "Саханефтегаз", "Сибнефтепродукт", "СибОил", "Смоленские топливные системы",
        "Союз", "Ставнефть", "СТС", "Сургут", "Терминал", "Топаз",
        "ТрансКам", "Транснефть", "Туймаада-Нефть", "ТЭС", "Укргаз", "УралСибНефть",
        "ХТК", "Чолпон", "Штиф", "Эко-газ", "Эконефть", "Эксперт",
        "Эталон", "ЮганскНефтеПродукт", "Юнигаз", "Єгаз", "Інтерлогос", "בטר פלייס",
        "גל", "آي بي تي", "أبيك", "أونايتد", "التعاون", "المناصير",
        "بتروناس", "جایگاه سوخت گاز CNG", "جوبترول", "خارج الخدمة", "ستار", "شركة الشرارة الذهبية",
        "شركة خدمات الطرق السريعة HSC", "طواف", "غاز تك", "فال", "نجاحات", "هايبكو",
        "پمپ گاز", "کلهر", "ปตท", "รักชูก้า", "მ-ოილი", "アポロステーション",
        "カーエネクス", "ユニーオイル", "中化", "中南石化", "中国油联", "中国海洋石油",
        "中国石化 Sinopec", "中国石化加油站", "中国石化（黄金杨梅渡加油站）", "中国石油BP", "中国石油加油站", "中国石油（PetroChina）",
        "中国石联", "中海油", "千越加油站", "华燃石油", "台亞", "台亞石油",
        "台塑", "台灣中油股份有限公司", "和顺石油", "宇佐美", "小海豚", "弘润石化",
        "强林石化", "新奥", "民营", "浙江石油", "独自ブランド", "総合エネルギー",
        "经典石化", "舜驰能源", "苏油石化", "道森石油", "Phoenix Petroleum", "Smart Gas",
        "Zitron", "One Fuels", "Marine Fuel", "Pilipinas Shell", "Kuwait Petroleum", "Raízen",
        "Z Energy", "Equinor", "Gazpromneft", "Rosneft", "Petrol", "NIS",
        "OMV Petrom"
    ]
  };
});
