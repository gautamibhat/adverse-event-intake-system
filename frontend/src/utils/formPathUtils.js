function parsePathSegment(rawPart) {
  const indexedMatch = rawPart.match(/^(.+)\[(\d+)\]$/);

  if (indexedMatch) {
    return {
      isArray: true,
      part: indexedMatch[1],
      index: Number(indexedMatch[2])
    };
  }

  return {
    isArray: rawPart.endsWith('[]'),
    part: rawPart.replace('[]', ''),
    index: 0
  };
}

export function withArrayIndex(configPath, index) {
  return configPath.replace(/\[\]/g, `[${index}]`);
}

export function getValueByPath(obj, configPath) {
  const parts = configPath.split('.');
  let current = obj;

  for (const rawPart of parts) {
    const { isArray, part, index } = parsePathSegment(rawPart);

    if (!current) return '';

    if (isArray) {
      current = current[part]?.[index];
    } else {
      current = current[part];
    }
  }

  return current ?? '';
}

export function setValueByPath(obj, configPath, value) {
  const copy = structuredClone(obj);
  const parts = configPath.split('.');

  let current = copy;

  parts.forEach((rawPart, index) => {
    const segment = parsePathSegment(rawPart);
    const isLast = index === parts.length - 1;

    if (segment.isArray) {
      if (!Array.isArray(current[segment.part])) {
        current[segment.part] = [];
      }

      if (!current[segment.part][segment.index]) {
        current[segment.part][segment.index] = {};
      }

      current = current[segment.part][segment.index];
      return;
    }

    if (isLast) {
      current[segment.part] = value;
      return;
    }

    if (!current[segment.part]) {
      current[segment.part] = {};
    }

    current = current[segment.part];
  });

  return copy;
}

export function getArrayByPath(obj, configPath) {
  const value = getValueByPath(obj, configPath);
  return Array.isArray(value) ? value : [];
}

export function setArrayByPath(obj, configPath, nextArray) {
  const copy = structuredClone(obj);
  const parts = configPath.split('.');
  let current = copy;

  parts.forEach((rawPart, index) => {
    const segment = parsePathSegment(rawPart);
    const isLast = index === parts.length - 1;

    if (segment.isArray) {
      if (!Array.isArray(current[segment.part])) {
        current[segment.part] = [];
      }

      if (!current[segment.part][segment.index]) {
        current[segment.part][segment.index] = {};
      }

      current = current[segment.part][segment.index];
      return;
    }

    if (isLast) {
      current[segment.part] = nextArray;
      return;
    }

    if (!current[segment.part]) {
      current[segment.part] = {};
    }

    current = current[segment.part];
  });

  return copy;
}

export function getValuesByConfigPath(source, configPath) {
  const results = [];

  function walk(current, parts) {
    if (!parts.length) {
      results.push(current);
      return;
    }

    const [rawPart, ...rest] = parts;
    const isArray = rawPart.includes('[]');
    const part = rawPart.replace('[]', '');

    if (isArray) {
      const entries = Array.isArray(current?.[part]) ? current[part] : [];
      entries.forEach((entry) => walk(entry, rest));
      return;
    }

    walk(current?.[part], rest);
  }

  walk(source, configPath.split('.'));
  return results;
}
