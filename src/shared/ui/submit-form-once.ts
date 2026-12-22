interface SubmittableForm {
    state: { isSubmitting: boolean };
    handleSubmit: () => Promise<void>;
}

// Two submit events can arrive in the same render, before the button becomes disabled.
export async function submitFormOnce(form: SubmittableForm): Promise<void> {
    if (form.state.isSubmitting === true) {
        return;
    }

    await form.handleSubmit();
}
