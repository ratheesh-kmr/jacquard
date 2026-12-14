import { useEffect } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import Link from '@tiptap/extension-link';
import { Bold, Italic, Heading2, List } from 'lucide-react';

export function TipTapEditor({ value, onChange }) {
  const editor = useEditor({
    extensions: [
      StarterKit,
      Link.configure({ openOnClick: false }),
      Placeholder.configure({ placeholder: 'Write or generate your blog article...' }),
    ],
    content: value || '',
    onUpdate: ({ editor: ed }) => onChange(ed.getHTML()),
  });

  useEffect(() => {
    if (editor && value !== undefined && editor.getHTML() !== value) {
      editor.commands.setContent(value || '', false);
    }
  }, [value, editor]);

  if (!editor) return null;

  return (
    <div className="rounded-xl border border-[#E2E1EC] bg-white overflow-hidden">
      <div className="flex items-center gap-1 px-3 py-2 border-b border-[#E2E1EC] bg-[#F8F7FC]">
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={`p-1.5 rounded-lg ${editor.isActive('bold') ? 'bg-[#E6F8F1] text-[#087F5B]' : 'text-[#5C5C66]'}`}
        >
          <Bold className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={`p-1.5 rounded-lg ${editor.isActive('italic') ? 'bg-[#E6F8F1] text-[#087F5B]' : 'text-[#5C5C66]'}`}
        >
          <Italic className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          className={`p-1.5 rounded-lg ${editor.isActive('heading', { level: 2 }) ? 'bg-[#E6F8F1] text-[#087F5B]' : 'text-[#5C5C66]'}`}
        >
          <Heading2 className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={`p-1.5 rounded-lg ${editor.isActive('bulletList') ? 'bg-[#E6F8F1] text-[#087F5B]' : 'text-[#5C5C66]'}`}
        >
          <List className="w-4 h-4" />
        </button>
      </div>
      <EditorContent
        editor={editor}
        className="prose prose-sm max-w-none p-4 min-h-[220px] focus:outline-none"
      />
    </div>
  );
}
