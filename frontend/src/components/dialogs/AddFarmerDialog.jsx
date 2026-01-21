// Reusable Add Farmer Dialog Wrapper
import React from "react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "../ui/dialog";
import FarmerForm from "../forms/FarmerForm";

const AddFarmerDialog = ({
    trigger,
    open,
    onOpenChange,
    onSubmit,
    isSubmitting = false,
}) => {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Add New Farmer</DialogTitle>
                    <DialogDescription>
                        Create a new farmer account. They will be able to log in with these
                        credentials.
                    </DialogDescription>
                </DialogHeader>
                <FarmerForm onSubmit={onSubmit} isSubmitting={isSubmitting} />
            </DialogContent>
        </Dialog>
    );
};

export default AddFarmerDialog;
