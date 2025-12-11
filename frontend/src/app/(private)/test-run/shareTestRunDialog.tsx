import * as React from 'react';
import { Dialog, DialogContent, DialogClose } from '@/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Copy as CopyIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ShareTestRunDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  shareLink: string;
}

const ShareTestRunDialog: React.FC<ShareTestRunDialogProps> = ({
  open,
  onOpenChange,
  shareLink,
}) => {
  const inputRef = React.useRef<HTMLInputElement>(null);

  const handleCopy = () => {
    if (inputRef.current) {
      inputRef.current.select();
      document.execCommand('copy');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[480px] rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <Tabs defaultValue="share" className="flex-1">
            <TabsList>
              <TabsTrigger
                value="share"
                className={cn(
                  'hover:bg-purple-100 hover:text-purple-700 transition-colors'
                )}
              >
                Share test run
              </TabsTrigger>
              <TabsTrigger
                value="public"
                className={cn(
                  'hover:bg-purple-100 hover:text-purple-700 transition-colors'
                )}
              >
                Share via public link
              </TabsTrigger>
            </TabsList>
          </Tabs>
          <DialogClose asChild></DialogClose>
        </div>

        <div className="space-y-2">
          <div className="flex gap-2">
            <Input
              readOnly
              ref={inputRef}
              value={shareLink}
              className="flex-1"
            />
            <Button
              onClick={handleCopy}
              variant={'secondary'}
              className="whitespace-nowrap"
            >
              <CopyIcon className="mr-2 h-4 w-4" />
              Copy link
            </Button>
          </div>
          <p className="text-xs text-gray-500 mt-2">
            Only accessible to your users onboarding on Test Management
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ShareTestRunDialog;
