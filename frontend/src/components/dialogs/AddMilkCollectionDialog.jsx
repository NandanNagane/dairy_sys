
import React, { useState } from "react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "../ui/dialog";
import MilkCollectionForm from "../forms/MilkCollectionForm";
import { useCreateMilkCollection } from "../../hooks/queries/useMilkCollections";

const AddMilkCollectionDialog = ({ trigger, open, onOpenChange }) => {
    // Use internal state if props aren't provided (uncontrolled mode support)
    const [internalOpen, setInternalOpen] = useState(false);

    const isControlled = open !== undefined && onOpenChange !== undefined;
    const isOpen = isControlled ? open : internalOpen;
    const setOpen = isControlled ? onOpenChange : setInternalOpen;

    const createMilkCollection = useCreateMilkCollection();

    const handleSubmit = async (data) => {
        try {
            await createMilkCollection.mutateAsync(data);
            setOpen(false);
        } catch (error) {
            console.error('Error recording milk collection:', error);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                {trigger}
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Record Milk Collection</DialogTitle>
                    <DialogDescription>
                        Add a new milk collection entry for a farmer.
                    </DialogDescription>
                </DialogHeader>
                <MilkCollectionForm onSubmit={handleSubmit} isSubmitting={createMilkCollection.isPending} />
            </DialogContent>
        </Dialog>
    );
};

export default AddMilkCollectionDialog;
