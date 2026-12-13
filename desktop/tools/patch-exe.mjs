// Ставит иконку StreamStorm и сведения о версии в .exe без Wine (чистый JS, resedit).
// node tools/patch-exe.mjs <exe> <ico> <version>
import * as ResEdit from "resedit";
import fs from "fs";
const [exe, ico, ver] = process.argv.slice(2);
const pe = ResEdit.NtExecutable.from(fs.readFileSync(exe), { ignoreCert: true });
const res = ResEdit.NtExecutableResource.from(pe);
const icon = ResEdit.Data.IconFile.from(fs.readFileSync(ico));
const groups = ResEdit.Resource.IconGroupEntry.fromEntries(res.entries);
const gid = groups.length ? groups[0].id : 1, lang = groups.length ? groups[0].lang : 1033;
ResEdit.Resource.IconGroupEntry.replaceIconsForResource(res.entries, gid, lang, icon.icons.map((i) => i.data));
const vi = ResEdit.Resource.VersionInfo.fromEntries(res.entries)[0] || ResEdit.Resource.VersionInfo.createEmpty();
const [a, b, c] = ver.split(".").map(Number);
vi.setFileVersion(a, b, c, 0, 1033); vi.setProductVersion(a, b, c, 0, 1033);
vi.setStringValues({ lang: 1033, codepage: 1200 }, {
  CompanyName: "StreamStorm", FileDescription: "StreamStorm Launcher", ProductName: "StreamStorm Launcher",
  InternalName: "StreamStorm Launcher", OriginalFilename: "StreamStorm Launcher.exe", LegalCopyright: "© StreamStorm",
  FileVersion: ver, ProductVersion: ver });
vi.outputToResourceEntries(res.entries);
res.outputResource(pe);
fs.writeFileSync(exe, Buffer.from(pe.generate()));
console.log("patched", exe);
