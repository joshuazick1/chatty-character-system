import { ChatMessage } from '../types';

export interface SanitizationOptions {
  removeHtml?: boolean;
  normalizeWhitespace?: boolean;
  removeControlChars?: boolean;
  normalizeUnicode?: boolean;
  removeExcessivePunctuation?: boolean;
  maxLineLength?: number;
  allowedHtmlTags?: string[];
  preserveFormatting?: boolean;
}

export interface SanitizationResult {
  originalContent: string;
  sanitizedContent: string;
  changes: string[];
  warnings: string[];
}

export class MessageSanitizer {
  private readonly DEFAULT_MAX_LINE_LENGTH = 200;

   /**
    * Sanitize message content with comprehensive cleaning
    */
   sanitizeMessage(
     message: ChatMessage,
     options: SanitizationOptions = {}
   ): SanitizationResult {
     const changes: string[] = [];
     const warnings: string[] = [];
     let content = message.content;

      // HTML removal (enabled by default for security)
      if (options.removeHtml !== false) {
       const htmlResult = this.removeHtml(content, options.allowedHtmlTags);
       if (htmlResult.changed) {
         content = htmlResult.content;
         changes.push('Removed HTML tags');
         warnings.push('HTML tags detected and removed');
       }
     }

      // Control character removal (enabled by default)
      if (options.removeControlChars !== false) {
       const controlResult = this.removeControlCharacters(content);
       if (controlResult.changed) {
         content = controlResult.content;
         changes.push('Removed control characters');
         warnings.push('Control characters detected and removed');
       }
     }

      // Unicode normalization (enabled by default)
      if (options.normalizeUnicode !== false) {
       const unicodeResult = this.normalizeUnicode(content);
       if (unicodeResult.changed) {
         content = unicodeResult.content;
          changes.push('Normalized Unicode characters');
       }
     }

     // Whitespace normalization
      if (options.normalizeWhitespace !== false) {
       const whitespaceResult = this.normalizeWhitespace(content, options.preserveFormatting);
       if (whitespaceResult.changed) {
         content = whitespaceResult.content;
         changes.push('Normalized whitespace');
       }
     }

      // Excessive punctuation removal (enabled by default)
      if (options.removeExcessivePunctuation !== false) {
       const punctuationResult = this.removeExcessivePunctuation(content);
       if (punctuationResult.changed) {
         content = punctuationResult.content;
          changes.push('Removed excessive punctuation');
         warnings.push('Excessive punctuation detected and reduced');
       }
     }

     // Line length normalization - only when maxLineLength is explicitly set
     if (options.maxLineLength !== undefined) {
       // For very long single line messages with no spaces, truncate to maxLength
       if (!content.includes('\n') && !content.includes(' ') && content.length > options.maxLineLength) {
         content = content.substring(0, options.maxLineLength);
         changes.push('Limited line length');
         warnings.push('Line exceeds maximum length');
       } else {
         const lineResult = this.normalizeLineLength(content, options.maxLineLength);
         if (lineResult.hasLongLines) {
           warnings.push('Line exceeds maximum length');
         }
         if (lineResult.changed) {
           content = lineResult.content;
           changes.push('Limited line length');
         }
       }
     }

     // Final trimming - only trim spaces, not tabs or newlines unless whitespace normalization was enabled
      if (options.normalizeWhitespace !== false) {
       content = content.trim();
     } else {
       // Only trim leading/trailing spaces but preserve tabs/newlines at start/end
       content = content.replace(/^[ ]+|[ ]+$/g, '');
     }

     return {
       originalContent: message.content,
       sanitizedContent: content,
       changes,
       warnings
     };
   }

  /**
   * Remove HTML tags from content
   */
  private removeHtml(content: string, allowedTags?: string[]): { content: string; changed: boolean } {
    const original = content;

    if (!allowedTags || allowedTags.length === 0) {
      // Remove all HTML tags but preserve content
      content = content.replace(/<[^>]*>/g, '');
    } else {
      // Remove only disallowed tags
      const allowedTagsPattern = allowedTags.join('|');
      const tagPattern = new RegExp(`<(?!/?(?:${allowedTagsPattern})\\b)[^>]*>`, 'gi');
      content = content.replace(tagPattern, '');
    }

    // Decode HTML entities
    content = this.decodeHtmlEntities(content);

    return {
      content,
      changed: content !== original
    };
  }

  /**
   * Decode HTML entities
   */
  private decodeHtmlEntities(content: string): string {
    const entityMap: { [key: string]: string } = {
      '&amp;': '&',
      '&lt;': '<',
      '&gt;': '>',
      '&quot;': '"',
      '&#39;': "'",
      '&#x27;': "'",
      '&#x2F;': '/',
      '&#x60;': '`',
      '&#x3D;': '='
    };

    return content.replace(/&[a-zA-Z0-9#]+;/g, (entity) => {
      return entityMap[entity] || entity;
    });
  }

   /**
    * Remove control characters
    */
   private removeControlCharacters(content: string): { content: string; changed: boolean } {
     const original = content;

     // Remove control characters but preserve newlines (\n = \x0A), tabs (\t = \x09), and carriage returns (\r = \x0D)
     content = content.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F]/g, '');

     return {
       content,
       changed: content !== original
     };
   }

  /**
   * Normalize Unicode characters
   */
  private normalizeUnicode(content: string): { content: string; changed: boolean } {
    const original = content;

    // Normalize to NFC form (canonical composition)
    content = content.normalize('NFC');

    // Replace common problematic Unicode characters
    const unicodeReplacements: { [key: string]: string } = {
      '\u2018': "'", // Left single quotation mark
      '\u2019': "'", // Right single quotation mark
      '\u201C': '"', // Left double quotation mark
      '\u201D': '"', // Right double quotation mark
      '\u2013': '-', // En dash
      '\u2014': '-', // Em dash
      '\u2026': '...', // Horizontal ellipsis
      '\u0336': '', // Combining long stroke overlay (strikethrough)
    };

    for (const [unicode, replacement] of Object.entries(unicodeReplacements)) {
      content = content.replace(new RegExp(unicode, 'g'), replacement);
    }

    return {
      content,
      changed: content !== original
    };
  }

   /**
    * Normalize whitespace
    */
   private normalizeWhitespace(content: string, preserveFormatting?: boolean): { content: string; changed: boolean } {
     const original = content;

     // Convert tabs to spaces
     content = content.replace(/\t/g, ' ');

     // Replace multiple spaces with single space
     content = content.replace(/ {2,}/g, ' ');

     // Normalize line breaks
     content = content.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

     if (preserveFormatting !== true) {
       // By default, collapse line breaks to spaces unless preserveFormatting is explicitly true
       content = content.replace(/\n/g, ' ');

       // Replace multiple spaces with single space (again, in case line break conversion created them)
       content = content.replace(/ {2,}/g, ' ');

      // Trim the result
      content = content.trim();
    } else {
      // Remove excessive line breaks (more than 2 consecutive)
      content = content.replace(/\n{3,}/g, '\n\n');

      // Trim each line
      content = content.split('\n').map(line => line.trim()).join('\n');
    }

    return {
      content,
      changed: content !== original
    };
  }

  /**
   * Remove excessive punctuation
   */
  private removeExcessivePunctuation(content: string): { content: string; changed: boolean } {
    const original = content;

    // Handle exclamation and question marks - preserve unique types in original order
    content = content.replace(/[!?]{2,}/g, (match) => {
      const hasExclamation = match.includes('!');
      const hasQuestion = match.includes('?');
      
      if (hasExclamation && hasQuestion) {
        // For mixed punctuation, preserve original order of first occurrence of each type
        const firstExclamation = match.indexOf('!');
        const firstQuestion = match.indexOf('?');
        
        if (firstQuestion < firstExclamation) {
          return '?!'; // Question mark came first
        } else {
          return '!?'; // Exclamation came first
        }
      } else if (hasExclamation) {
        return '!'; // Multiple exclamations become single !
      } else {
        return '?'; // Multiple questions become single ?
      }
    });

    // Handle other punctuation
    content = content.replace(/[.]{3,}/g, '...'); // Keep ellipsis as is
    content = content.replace(/[,]{2,}/g, ','); // Reduce multiple commas to one
    content = content.replace(/-{3,}/g, '--'); // Reduce multiple dashes

    return {
      content,
      changed: content !== original
    };
  }

   /**
    * Normalize line lengths
    */
   private normalizeLineLength(content: string, maxLength: number): { content: string; changed: boolean; hasLongLines: boolean } {
     const original = content;
     const lines = content.split('\n');
     const normalizedLines: string[] = [];
     let hasLongLines = false;

     for (const line of lines) {
       if (line.length <= maxLength) {
         normalizedLines.push(line);
       } else {
         hasLongLines = true;
         // Break long lines at word boundaries or character boundaries if no spaces
         if (line.includes(' ')) {
           const words = line.split(' ');
           let currentLine = '';

           for (const word of words) {
             // If adding this word would exceed maxLength
             if ((currentLine + (currentLine ? ' ' : '') + word).length > maxLength) {
               if (currentLine) {
                 normalizedLines.push(currentLine);
                 currentLine = word;
               } else {
                 // Word itself is too long, break it
                 if (word.length > maxLength) {
                   for (let i = 0; i < word.length; i += maxLength) {
                     normalizedLines.push(word.slice(i, i + maxLength));
                   }
                 } else {
                   normalizedLines.push(word);
                 }
               }
             } else {
               currentLine += (currentLine ? ' ' : '') + word;
             }
           }

           if (currentLine) {
             normalizedLines.push(currentLine);
           }
         } else {
           // No spaces, break at character boundaries
           for (let i = 0; i < line.length; i += maxLength) {
             normalizedLines.push(line.slice(i, i + maxLength));
           }
         }
       }
     }

     content = normalizedLines.join('\n');

     return {
       content,
       changed: content !== original,
       hasLongLines
     };
   }

  /**
   * Advanced sanitization for specific content types
   */
  sanitizeForAI(content: string): string {
    let sanitized = content;

    // Remove or replace content that might confuse AI
    sanitized = sanitized.replace(/```[\s\S]*?```/g, '[CODE_BLOCK]'); // Replace code blocks
    sanitized = sanitized.replace(/`([^`]+)`/g, '$1'); // Remove inline code formatting
    sanitized = sanitized.replace(/\*\*([^*]+)\*\*/g, '$1'); // Remove bold formatting
    sanitized = sanitized.replace(/\*([^*]+)\*/g, '$1'); // Remove italic formatting

    // Ensure proper sentence endings
    if (sanitized && !sanitized.match(/[.!?]$/)) {
      sanitized += '.';
    }

    return sanitized.trim();
  }

  /**
   * Sanitize for database storage
   */
  sanitizeForStorage(content: string): string {
    let sanitized = content;

    // Escape special characters that might cause issues
    sanitized = sanitized.replace(/\\/g, '\\\\'); // Escape backslashes
    sanitized = sanitized.replace(/'/g, "\\'"); // Escape single quotes
    sanitized = sanitized.replace(/"/g, '\\"'); // Escape double quotes

    // Limit length for database fields
    if (sanitized.length > 10000) {
      sanitized = sanitized.substring(0, 10000) + '...';
    }

    return sanitized;
  }
}