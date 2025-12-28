import React, { useState, useRef, useEffect } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';

interface MindMapEditorProps {
    initialContent: string;
    onChange: (content: string) => void;
    onSubmit?: () => void;
    placeholder?: string;
    readOnly?: boolean;
}

export const MindMapEditor: React.FC<MindMapEditorProps> = ({ initialContent, onChange, onSubmit, placeholder, readOnly = false }) => {
    const [lines, setLines] = useState<{ id: string; text: string; level: number }[]>(() => {
        if (!initialContent) return [{ id: crypto.randomUUID(), text: '', level: 0 }];
        const rawLines = initialContent.split('\n');
        return rawLines.map(line => {
            const match = line.match(/^(\s*)/);
            const spaces = match ? match[0].length : 0;
            return {
                id: crypto.randomUUID(),
                text: line.trim(),
                level: Math.floor(spaces / 2)
            };
        });
    });

    const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
    const inputRefs = useRef<Map<string, HTMLInputElement>>(new Map());

    // Sync back to parent string format
    useEffect(() => {
        const text = lines.map(line => '  '.repeat(line.level) + line.text).join('\n');
        // Only trigger change if it's different to avoid loops, though in this simple case distinct value check is enough
        onChange(text);
    }, [lines]); // Removed onChange from dependency to avoid loop if parent updates reference

    const handleTextChange = (id: string, newText: string) => {
        setLines(prev => prev.map(line => line.id === id ? { ...line, text: newText } : line));
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number, id: string) => {
        if (readOnly) return;
        
        if (e.key === 'Enter') {
            e.preventDefault();
            if (e.ctrlKey && onSubmit) {
                onSubmit();
                return;
            }
            const currentLine = lines[index];
            const newLine = { id: crypto.randomUUID(), text: '', level: currentLine.level };
            const newLines = [...lines];
            newLines.splice(index + 1, 0, newLine);
            setLines(newLines);
            setTimeout(() => inputRefs.current.get(newLine.id)?.focus(), 0);
        } 
        else if (e.key === 'Backspace') {
            const currentLine = lines[index];
            if (currentLine.text === '') {
                if (currentLine.level > 0) {
                    e.preventDefault();
                    setLines(prev => prev.map((l, i) => i === index ? { ...l, level: l.level - 1 } : l));
                } else {
                    if (lines.length > 1) {
                         e.preventDefault();
                         const prevLine = lines[index - 1];
                         const newLines = lines.filter((_, i) => i !== index);
                         setLines(newLines);
                         setTimeout(() => {
                             const el = inputRefs.current.get(prevLine.id);
                             if(el) {
                                 el.focus();
                             }
                         }, 0);
                    }
                }
            } else if (e.currentTarget.selectionStart === 0 && currentLine.level > 0) {
                 e.preventDefault();
                 setLines(prev => prev.map((l, i) => i === index ? { ...l, level: l.level - 1 } : l));
            }
        }
        else if (e.key === 'Tab') {
            e.preventDefault();
            if (e.shiftKey) {
                 setLines(prev => prev.map((l, i) => i === index ? { ...l, level: Math.max(0, l.level - 1) } : l));
            } else {
                 setLines(prev => prev.map((l, i) => i === index ? { ...l, level: l.level + 1 } : l));
            }
        }
        else if (e.key === 'ArrowUp' && index > 0) {
            e.preventDefault();
            inputRefs.current.get(lines[index - 1].id)?.focus();
        }
        else if (e.key === 'ArrowDown' && index < lines.length - 1) {
             e.preventDefault();
             inputRefs.current.get(lines[index + 1].id)?.focus();
        }
    };

    const handleIndent = () => {
        if (readOnly || focusedIndex === null) return;
        setLines(prev => prev.map((l, i) => i === focusedIndex ? { ...l, level: l.level + 1 } : l));
        setTimeout(() => inputRefs.current.get(lines[focusedIndex].id)?.focus(), 0);
    };

    const handleOutdent = () => {
        if (readOnly || focusedIndex === null) return;
        setLines(prev => prev.map((l, i) => i === focusedIndex ? { ...l, level: Math.max(0, l.level - 1) } : l));
        setTimeout(() => inputRefs.current.get(lines[focusedIndex].id)?.focus(), 0);
    };

    return (
        <div className="flex flex-col h-full relative">
            <div className="flex-1 overflow-y-auto pb-10">
                <div className="flex flex-col gap-0.5 pb-2">
                    {lines.map((line, index) => {
                        const nextLine = lines[index + 1];
                        const hasChildren = nextLine && nextLine.level > line.level;
                        
                        return (
                            <div 
                                key={line.id} 
                                className="flex items-center group relative"
                                style={{ paddingLeft: `${line.level * 20}px` }}
                            >
                                {line.level > 0 && (
                                    <div className="absolute left-0 top-0 bottom-0 border-l border-slate-200"
                                        style={{ left: `${(line.level * 20) - 10}px` }} 
                                    />
                                )}

                                <div className="w-5 h-6 flex items-center justify-center flex-shrink-0 mr-1 select-none">
                                    {hasChildren ? (
                                        <span className="text-[10px] text-purple-400 transform scale-x-125">▼</span>
                                    ) : (
                                        <span className="text-[6px] text-slate-300">●</span>
                                    )}
                                </div>

                                <div className="flex-1 flex items-center relative">
                                    <input
                                        ref={el => {
                                            if (el) inputRefs.current.set(line.id, el);
                                            else inputRefs.current.delete(line.id);
                                        }}
                                        readOnly={readOnly}
                                        value={line.text}
                                        onChange={(e) => handleTextChange(line.id, e.target.value)}
                                        onKeyDown={(e) => handleKeyDown(e, index, line.id)}
                                        onFocus={() => setFocusedIndex(index)}
                                        className="flex-1 bg-transparent border-none outline-none text-sm text-slate-700 font-medium py-1 focus:bg-purple-50/50 rounded px-1 transition-colors"
                                        placeholder={index === 0 && !line.text ? placeholder : ''}
                                        autoComplete="off"
                                    />
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
            
            {/* Bottom Toolbar - Only show if not readOnly */}
             {!readOnly && (
                 <div className="absolute bottom-0 left-0 right-0 flex justify-center pointer-events-none pb-1 z-10">
                     <div className="flex items-center gap-4 p-1 bg-white/95 backdrop-blur border border-purple-100 rounded-full shadow-sm pointer-events-auto">
                        <button 
                            onClick={handleOutdent}
                            disabled={focusedIndex === null} 
                            className="w-16 py-1.5 text-purple-700 hover:bg-purple-50 rounded-full disabled:opacity-30 transition-all flex justify-center active:bg-purple-100"
                        >
                            <ArrowLeft className="w-5 h-5" />
                        </button>
                        <div className="h-4 w-px bg-slate-200"></div>
                        <button 
                            onClick={handleIndent}
                            disabled={focusedIndex === null}
                            className="w-16 py-1.5 text-purple-700 hover:bg-purple-50 rounded-full disabled:opacity-30 transition-all flex justify-center active:bg-purple-100"
                        >
                            <ArrowRight className="w-5 h-5" />
                        </button>
                     </div>
                </div>
             )}
        </div>
    );
};