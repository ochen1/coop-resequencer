'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle, ExternalLink, Github, Instagram, Linkedin } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface FirstLoadWarningModalProps {
  shouldShowAlways?: boolean;
  onDismiss?: () => void;
}

export function FirstLoadWarningModal({ shouldShowAlways = true, onDismiss }: FirstLoadWarningModalProps) {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    // Show warning on every page load if shouldShowAlways is true
    if (shouldShowAlways) {
      setIsOpen(true);
    }
  }, [shouldShowAlways]);

  const handleDismiss = () => {
    setIsOpen(false);
    onDismiss?.();
  };

  if (!isOpen) return null;

  return (
    <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
      {/* Header */}
      <div className="bg-red-50 border-b border-red-200 px-6 py-4 flex items-start gap-3">
        <AlertTriangle className="h-6 w-6 text-red-600 flex-shrink-0 mt-0.5" />
        <div>
          <h2 className="font-semibold text-red-900 text-lg">Important Warning</h2>
        </div>
      </div>

      {/* Content */}
      <div className="px-6 py-4 space-y-3">
        <p className="text-sm text-gray-700">
          This project is <strong>vibe coded with minimal testing</strong>. 
        </p>
        <p className="text-sm text-gray-700">
          <strong>Do not trust any outputs</strong> without independent verification.
        </p>
        <p className="text-xs text-gray-600">
          Always consult with your Co-op advisor before making any decisions based on this tool.
        </p>
      </div>

        {/* Footer with Links */}
        <div className="bg-gray-50 border-t border-gray-200 px-6 py-3 space-y-3">
          <div className="text-xs text-gray-600">
            <p className="mb-2"><strong>License:</strong> MIT</p>
            <p className="mb-2"><strong>Contact the author:</strong></p>
            <div className="flex gap-3">
              <a
                href="https://github.com/ochen1/coop-resequencer"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:text-blue-800 font-medium inline-flex items-center gap-1"
              >
                GitHub
                <Github className="h-3 w-3" />
              </a>
              <a
                href="https://www.instagram.com/__undefined_username__/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-pink-600 hover:text-pink-800 font-medium inline-flex items-center gap-1"
              >
                Instagram
                <Instagram className="h-3 w-3" />
              </a>
              <a
                href="https://www.linkedin.com/in/youdong/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-700 hover:text-blue-900 font-medium inline-flex items-center gap-1"
              >
                LinkedIn
                <Linkedin className="h-3 w-3" />
              </a>
            </div>
          </div>
        </div>

      {/* Button */}
      <div className="px-6 py-4 border-t border-gray-200 flex gap-2">
        <Button
          onClick={handleDismiss}
          className="flex-1 bg-uofa-green hover:bg-uofa-green/90 text-white"
        >
          I Understand
        </Button>
      </div>
    </div>
  );
}
