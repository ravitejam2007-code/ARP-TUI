export type SymbolKind =
  | 'function'
  | 'class'
  | 'method'
  | 'interface'
  | 'type'
  | 'const'
  | 'import'
  | 'export';

export interface ASTSymbol {
  name: string;
  kind: SymbolKind;
  file: string;
  lineStart: number;
  lineEnd: number;
  codeSnippet: string;
  exports?: boolean;
}

export interface ASTFileAnalysis {
  file: string;
  symbols: ASTSymbol[];
  imports: string[];
  exports: string[];
}

export class ASTEngine {
  private static FUNCTION_REGEX = /(?:export\s+)?(?:async\s+)?function\s+([a-zA-Z0-9_$]+)\s*\(([^)]*)\)/g;
  private static CLASS_REGEX = /(?:export\s+)?class\s+([a-zA-Z0-9_$]+)(?:\s+extends\s+[a-zA-Z0-9_$]+)?/g;
  private static INTERFACE_REGEX = /(?:export\s+)?interface\s+([a-zA-Z0-9_$]+)/g;
  private static TYPE_REGEX = /(?:export\s+)?type\s+([a-zA-Z0-9_$]+)\s*=/g;
  private static CONST_REGEX = /(?:export\s+)?const\s+([a-zA-Z0-9_$]+)\s*[:=]/g;
  private static IMPORT_REGEX = /import\s+[\s\S]*?\s+from\s+['"]([^'"]+)['"]/g;

  public static parseContent(file: string, content: string): ASTFileAnalysis {
    const lines = content.split('\n');
    const symbols: ASTSymbol[] = [];
    const imports: string[] = [];
    const exports: string[] = [];

    // Parse imports
    let importMatch: RegExpExecArray | null;
    while ((importMatch = this.IMPORT_REGEX.exec(content)) !== null) {
      const source = importMatch[1];
      if (!imports.includes(source)) {
        imports.push(source);
      }
    }

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const lineNum = i + 1;

      // Check functions
      let fnMatch: RegExpExecArray | null;
      this.FUNCTION_REGEX.lastIndex = 0;
      if ((fnMatch = this.FUNCTION_REGEX.exec(line)) !== null) {
        const name = fnMatch[1];
        const isExport = line.includes('export');
        if (isExport && !exports.includes(name)) exports.push(name);
        symbols.push({
          name,
          kind: 'function',
          file,
          lineStart: lineNum,
          lineEnd: Math.min(lines.length, lineNum + 15),
          codeSnippet: line.slice(0, 120),
          exports: isExport,
        });
      }

      // Check classes
      let classMatch: RegExpExecArray | null;
      this.CLASS_REGEX.lastIndex = 0;
      if ((classMatch = this.CLASS_REGEX.exec(line)) !== null) {
        const name = classMatch[1];
        const isExport = line.includes('export');
        if (isExport && !exports.includes(name)) exports.push(name);
        symbols.push({
          name,
          kind: 'class',
          file,
          lineStart: lineNum,
          lineEnd: Math.min(lines.length, lineNum + 30),
          codeSnippet: line.slice(0, 120),
          exports: isExport,
        });
      }

      // Check interfaces
      let interfaceMatch: RegExpExecArray | null;
      this.INTERFACE_REGEX.lastIndex = 0;
      if ((interfaceMatch = this.INTERFACE_REGEX.exec(line)) !== null) {
        const name = interfaceMatch[1];
        const isExport = line.includes('export');
        if (isExport && !exports.includes(name)) exports.push(name);
        symbols.push({
          name,
          kind: 'interface',
          file,
          lineStart: lineNum,
          lineEnd: Math.min(lines.length, lineNum + 10),
          codeSnippet: line.slice(0, 120),
          exports: isExport,
        });
      }

      // Check types
      let typeMatch: RegExpExecArray | null;
      this.TYPE_REGEX.lastIndex = 0;
      if ((typeMatch = this.TYPE_REGEX.exec(line)) !== null) {
        const name = typeMatch[1];
        const isExport = line.includes('export');
        if (isExport && !exports.includes(name)) exports.push(name);
        symbols.push({
          name,
          kind: 'type',
          file,
          lineStart: lineNum,
          lineEnd: Math.min(lines.length, lineNum + 5),
          codeSnippet: line.slice(0, 120),
          exports: isExport,
        });
      }
    }

    return {
      file,
      symbols,
      imports,
      exports,
    };
  }
}
