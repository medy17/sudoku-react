import type { Metadata } from 'next';
import './globals.css';
import { Toaster } from '@/components/ui/toaster';
import { SudokuProvider } from '@/store/SudokuContext';

export const metadata: Metadata = {
    title: 'Sudoku — React + shadcn',
    description: 'Responsive Sudoku with shadcn/ui and Next.js',
};

export default function RootLayout({
                                       children,
                                   }: {
    children: React.ReactNode;
}) {
    return (
        <html lang="en-GB">
        <body className="min-h-screen bg-background text-foreground">
        <SudokuProvider>
            {children}
            <Toaster />
        </SudokuProvider>
        </body>
        </html>
    );
}