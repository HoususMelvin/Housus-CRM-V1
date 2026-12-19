const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const IMAGE_RE = /\.(png|jpe?g|webp|avif)$/i;
const ACRONYMS = new Set(["ev", "bbq", "vip", "kl", "tv"]);

function formatFacilityName(folder) {
  const cleaned = folder.replace(/^\d+-/, "");
  const words = cleaned.split(/[-_]+/).filter(Boolean);
  if (words.length === 0) return folder;

  const formatted = words
    .map((word) => (ACRONYMS.has(word.toLowerCase()) ? word.toUpperCase() : word.toLowerCase()))
    .join(" ");

  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

function compareHeroFiles(a, b) {
  const aHero = /^hero\./i.test(a);
  const bHero = /^hero\./i.test(b);
  if (aHero !== bHero) return aHero ? -1 : 1;
  return a.localeCompare(b, undefined, { numeric: true });
}

function listImages(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && !entry.name.startsWith(".") && IMAGE_RE.test(entry.name))
    .map((entry) => entry.name);
}

module.exports = function propertyAssetsLoader() {
  this.cacheable(false);

  const assetsDir = path.resolve(this.rootContext, "assets");
  this.addContextDependency(assetsDir);

  const imports = [];
  const hashToVar = new Map();
  let importIdx = 0;
  const addImport = (relParts) => {
    const absPath = path.join(assetsDir, ...relParts);
    const hash = crypto.createHash("sha1").update(fs.readFileSync(absPath)).digest("hex");
    if (hashToVar.has(hash)) return hashToVar.get(hash);
    const varName = `img_${importIdx++}`;
    const importPath = `../assets/${relParts.join("/")}`;
    imports.push(`import ${varName} from ${JSON.stringify(importPath)};`);
    hashToVar.set(hash, varName);
    return varName;
  };

  const heroEntries = [];
  const facilityEntries = [];
  const galleryEntries = [];

  if (fs.existsSync(assetsDir)) {
    const propertyDirs = [];
    const topDirs = fs
      .readdirSync(assetsDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && !entry.name.startsWith(".") && entry.name !== "partner-logos")
      .map((entry) => entry.name)
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

    for (const dirName of topDirs) {
      const fullPath = path.join(assetsDir, dirName);
      this.addContextDependency(fullPath);
      const hasHeroOrFacilities =
        fs.existsSync(path.join(fullPath, "hero")) ||
        fs.existsSync(path.join(fullPath, "facilities")) ||
        fs.existsSync(path.join(fullPath, "gallery"));
      if (hasHeroOrFacilities) {
        propertyDirs.push({ slug: dirName, relParts: [dirName], propDir: fullPath });
      } else {
        // Also support grouped folders like src/assets/damansara-height/<slug>/
        const subDirs = fs
          .readdirSync(fullPath, { withFileTypes: true })
          .filter((entry) => entry.isDirectory() && !entry.name.startsWith("."))
          .map((entry) => entry.name)
          .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
        for (const subName of subDirs) {
          const subPath = path.join(fullPath, subName);
          if (
            fs.existsSync(path.join(subPath, "hero")) ||
            fs.existsSync(path.join(subPath, "facilities")) ||
            fs.existsSync(path.join(subPath, "gallery"))
          ) {
            this.addContextDependency(subPath);
            propertyDirs.push({ slug: subName, relParts: [dirName, subName], propDir: subPath });
          }
        }
      }
    }

    for (const { slug, relParts, propDir } of propertyDirs) {
      // 1. Hero images: src/assets/.../<slug>/hero/*
      const heroDir = path.join(propDir, "hero");
      if (fs.existsSync(heroDir) && fs.statSync(heroDir).isDirectory()) {
        this.addContextDependency(heroDir);
        const heroFiles = listImages(heroDir).sort(compareHeroFiles);
        if (heroFiles.length > 0) {
          const vars = heroFiles.map((file) => addImport([...relParts, "hero", file]));
          heroEntries.push(`  [${JSON.stringify(slug)}, [${vars.join(", ")}]]`);
        }
      }

      // 2. Facility images: src/assets/.../<slug>/facilities/<facility>/*
      const facilitiesDir = path.join(propDir, "facilities");
      if (fs.existsSync(facilitiesDir) && fs.statSync(facilitiesDir).isDirectory()) {
        this.addContextDependency(facilitiesDir);
        const facilityFolders = fs
          .readdirSync(facilitiesDir, { withFileTypes: true })
          .filter((entry) => entry.isDirectory() && !entry.name.startsWith("."))
          .map((entry) => entry.name)
          .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

        const items = [];
        for (const folder of facilityFolders) {
          const folderPath = path.join(facilitiesDir, folder);
          this.addContextDependency(folderPath);
          const files = listImages(folderPath).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
          const label = formatFacilityName(folder);
          for (const file of files) {
            const varName = addImport([...relParts, "facilities", folder, file]);
            items.push(`{ name: ${JSON.stringify(label)}, image: ${varName} }`);
          }
        }
        if (items.length > 0) {
          facilityEntries.push(`  [${JSON.stringify(slug)}, [${items.join(", ")}]]`);
        }
      }

      // 3. Gallery-only images: src/assets/.../<slug>/gallery/*
      const galleryDir = path.join(propDir, "gallery");
      if (fs.existsSync(galleryDir) && fs.statSync(galleryDir).isDirectory()) {
        this.addContextDependency(galleryDir);
        const galleryFiles = listImages(galleryDir).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
        if (galleryFiles.length > 0) {
          const vars = galleryFiles.map((file) => addImport([...relParts, "gallery", file]));
          galleryEntries.push(`  [${JSON.stringify(slug)}, [${vars.join(", ")}]]`);
        }
      }
    }
  }

  return `${imports.join("\n")}

const heroBySlug = new Map([
${heroEntries.join(",\n")}
]);

const facilitiesBySlug = new Map([
${facilityEntries.join(",\n")}
]);

const galleryBySlug = new Map([
${galleryEntries.join(",\n")}
]);

export function getHeroImages(slug) {
  return heroBySlug.get(slug) ?? [];
}

export function getFacilityImages(slug) {
  return facilitiesBySlug.get(slug) ?? [];
}

export function getGalleryImages(slug) {
  return galleryBySlug.get(slug) ?? [];
}

export function heroImagesFor(slug, fallback = []) {
  const images = getHeroImages(slug);
  return images.length > 0 ? images : fallback;
}

export function facilityImagesFor(slug, fallback = []) {
  const images = getFacilityImages(slug);
  return images.length > 0 ? images : fallback;
}

export function galleryImagesFor(slug, fallback = []) {
  const images = getGalleryImages(slug);
  return images.length > 0 ? images : fallback;
}
`;
};
