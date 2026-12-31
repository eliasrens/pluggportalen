// Figurerna i 3D (#1036): så mycket av horn, öron, antenner och tofsar som syns bredvid hatten i dagens platta bild, i bildens
// mått i kvadrat. Mätt i webbläsaren ur avatarMarkup, med figuren i en färg och hatten i en annan. Bara det som syns
// tydligt (minst 7) står med: det mindre är hattens kantutjämning eller en flisa som får döljas.
export const BILDYTOR = {
  bee: { partyhatt: 65, krona: 11, tomtemossa: 10, trollkarlshatt: 55, strahatt: 10, cowboyhatt: 28, riddarhjalm: 39, "myst-manhatt": 42, "myst-stjarnkrona": 14, "hw-haxhatt": 59, "jul-tomteluva": 15, "jul-luciakrona": 12 },
  rabbit: { partyhatt: 206, krona: 84, trollkarlshatt: 172, cowboyhatt: 51, riddarhjalm: 123, "myst-manhatt": 114, "myst-stjarnkrona": 82, "hw-haxhatt": 192, "hw-pumpahuvud": 35, "jul-tomteluva": 38, "jul-luciakrona": 68 },
  deer: { partyhatt: 145, krona: 44, tomtemossa: 31, trollkarlshatt: 136, vintermossa: 22, strahatt: 19, cowboyhatt: 59, riddarhjalm: 108, "myst-manhatt": 101, "myst-stjarnkrona": 46, "hw-haxhatt": 139, "hw-pumpahuvud": 15, "jul-tomteluva": 38, "jul-luciakrona": 32 },
  dragon: { partyhatt: 165, tomtemossa: 44, trollkarlshatt: 150, vintermossa: 28, strahatt: 35, cowboyhatt: 82, riddarhjalm: 131, "myst-manhatt": 129, "hw-haxhatt": 159, "hw-pumpahuvud": 13, "jul-tomteluva": 50, "jul-luciakrona": 20 },
  goat: { partyhatt: 129, krona: 29, trollkarlshatt: 110, cowboyhatt: 23, riddarhjalm: 78, "myst-manhatt": 73, "myst-stjarnkrona": 27, "hw-haxhatt": 123, "jul-luciakrona": 13 },
  cow: { partyhatt: 75, trollkarlshatt: 62, riddarhjalm: 39, "myst-manhatt": 38, "hw-haxhatt": 69 },
  pig: { partyhatt: 160, tomtemossa: 77, trollkarlshatt: 154, vintermossa: 76, cowboyhatt: 80, kockmossa: 104, vikinghjalm: 68, riddarhjalm: 158, "myst-manhatt": 154, "hw-haxhatt": 151, "hw-pumpahuvud": 48, "jul-tomteluva": 104, "jul-luciakrona": 67 },
  chick: { partyhatt: 36, trollkarlshatt: 16, "hw-haxhatt": 28, "jul-luciakrona": 8 },
  "jul-av-ren": { keps: 105, partyhatt: 440, krona: 174, tomtemossa: 210, trollkarlshatt: 407, vintermossa: 190, strahatt: 198, cowboyhatt: 274, kockmossa: 142, vikinghjalm: 112, riddarhjalm: 357, "myst-manhatt": 347, "myst-stjarnkrona": 181, "hw-haxhatt": 421, "hw-pumpahuvud": 202, "jul-tomteluva": 231, "jul-luciakrona": 229 },
  "robot 2": { keps: 8, partyhatt: 129, krona: 57, tomtemossa: 61, trollkarlshatt: 128, vintermossa: 53, strahatt: 67, cowboyhatt: 103, kockmossa: 11, riddarhjalm: 121, "myst-manhatt": 123, "myst-stjarnkrona": 66, "hw-haxhatt": 129, "hw-pumpahuvud": 56, "jul-tomteluva": 71, "jul-luciakrona": 73 },
  "robot vass": { partyhatt: 80, tomtemossa: 68, trollkarlshatt: 79, vintermossa: 63, strahatt: 70, cowboyhatt: 78, kockmossa: 31, riddarhjalm: 76, "myst-manhatt": 77, "hw-haxhatt": 80, "hw-pumpahuvud": 44, "jul-tomteluva": 65, "jul-luciakrona": 43 },
};

// Här syns delen inte i dagens bild, eller bara som en spets eller en svart kontur. Då är den helt borta under hatten.
export const GOMDA = {
  dragon: ["keps", "krona", "kockmossa", "vikinghjalm", "myst-stjarnkrona"],
  rabbit: ["keps", "tomtemossa", "vintermossa", "strahatt", "kockmossa", "vikinghjalm"],
  pig: ["keps", "krona", "strahatt", "myst-stjarnkrona"],
  cow: ["keps", "krona", "tomtemossa", "vintermossa", "strahatt", "cowboyhatt", "kockmossa", "vikinghjalm", "myst-blomkrans", "myst-stjarnkrona", "hw-pumpahuvud", "jul-tomteluva", "jul-luciakrona"],
  hamster: ["keps", "krona", "strahatt", "myst-stjarnkrona"],
  chick: ["keps", "krona", "tomtemossa", "vintermossa", "strahatt", "cowboyhatt", "kockmossa", "vikinghjalm", "riddarhjalm", "myst-manhatt", "myst-stjarnkrona", "hw-pumpahuvud", "jul-tomteluva"],
  deer: ["keps", "kockmossa", "vikinghjalm"],
  goat: ["keps", "tomtemossa", "vintermossa", "strahatt", "kockmossa", "vikinghjalm", "hw-pumpahuvud", "jul-tomteluva"],
  owl: ["hw-kattoron"],
  bee: ["keps", "vintermossa", "kockmossa", "vikinghjalm", "hw-pumpahuvud"],
  "robot 2": ["vikinghjalm", "djuroron", "hw-kattoron"],
  "robot vass": ["keps", "krona", "vikinghjalm", "myst-stjarnkrona"],
};
