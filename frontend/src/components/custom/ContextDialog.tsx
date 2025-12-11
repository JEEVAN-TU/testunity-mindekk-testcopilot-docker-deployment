'use client';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { MessageSquarePlus } from 'lucide-react';
import { useState } from 'react';

type ContextDialogProps = {
  isOpen: boolean;
  onClose: () => void;
  onSave: (context: string) => void;
  initialContext?: string;
  title?: string;
  description?: string;
  placeholder?: string;
};

export function ContextDialog({
  isOpen,
  onClose,
  onSave,
  initialContext = '',
  title = 'Add Context',
  description = 'Provide additional context to generate more accurate test cases',
  placeholder = 'Describe what this screen/frame represents, user actions, or any important details...',
}: ContextDialogProps) {
  const [context, setContext] = useState(initialContext);

  const handleSave = () => {
    onSave(context);
    onClose();
  };

  const handleClose = () => {
    setContext(initialContext);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageSquarePlus className="h-5 w-5 text-purple-600" />
            {title}
          </DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <div className="py-4">
          <Textarea
            value={context}
            onChange={(e) => setContext(e.target.value)}
            placeholder={placeholder}
            className="min-h-[200px] resize-none"
            autoFocus
          />
          <p className="text-xs text-muted-foreground mt-2">
            💡 Examples: &ldquo;User login page with email/password
            fields&rdquo;, &ldquo;Dashboard showing analytics charts&rdquo;,
            &ldquo;Error state when network fails&rdquo;
          </p>
          {context.length > 0 && (
            <p className="text-xs text-gray-500 mt-1">
              {context.length} characters
            </p>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            className="bg-purple-600 hover:bg-purple-700"
          >
            Save Context
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
