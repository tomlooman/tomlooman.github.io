import React, { useState } from "react";
import { TextField, Button, CircularProgress } from "@mui/material";
import SendRoundedIcon from '@mui/icons-material/SendRounded';
import { useTheme, useMediaQuery } from '@mui/material';
import style from "./SingleInputForm.module.scss";

interface SingleInputFormProps {
    placement: "homepage" | "footer" | "inline" | "article-end";
    placeholder?: string;
    inputLabelProps?: any;
    inputProps?: any;
}

async function subscribe(email: string) {
    const formData = new FormData();
    formData.append("email_address", email);

    const response = await fetch("https://app.kit.com/forms/8905753/subscriptions", {
        method: "POST",
        headers: { Accept: "application/json" },
        body: formData,
        signal: AbortSignal.timeout(15000),
    });

    // Kit can return HTTP 200 for a rejected submission.
    return response.ok && (await response.json()).status === "success";
}

const SingleInputForm: React.FC<SingleInputFormProps> = ({
    placement,
    placeholder,
    inputLabelProps,
    inputProps,
}) => {
    const orange = "#f26535";
    const formId = `newsletter-${placement}`;
    const submitText = "Subscribe";
    const [value, setValue] = useState("");
    const [status, setStatus] = useState<"idle" | "loading" | "accepted" | "error">("idle");
    const loading = status === "loading";

    const theme = useTheme();
    const isSmallScreen = useMediaQuery(theme.breakpoints.down('md'));

    const handleSubmit = async () => {
        const email = value.trim();
        if (!email || loading) return;

        setStatus("loading");
        const accepted = await subscribe(email).catch(() => false);
        setStatus(accepted ? "accepted" : "error");

        try {
            window.plausible?.(accepted ? "Newsletter Accepted" : "Newsletter Error", { props: { placement } });
        } catch {
            // Analytics must never prevent a signup or change its result.
        }
    };

    if (status === "accepted") {
        return <p role="status">Check your email to confirm your subscription.</p>;
    }

    const form = (
        <form
            id={formId}
            method="post"
            className={style.singleInputFormWrapper}
            onSubmit={(e) => {
                e.preventDefault();
                handleSubmit();
            }}
        >
            <TextField
                id={`${formId}-email`}
                name="email"
                variant="outlined"
                type="email"
                autoComplete="email"
                size="small"
                value={value}
                placeholder={placeholder || ""}
                label="Email"
                onChange={(e) => setValue(e.target.value)}
                disabled={loading}
                classes={{ root: style.textFieldRoot }}
                slotProps={{
                htmlInput: {
                    required: true,
                    pattern: ".+@.+\\..+",
                    title: "Enter an email address like name@example.com.",
                },
                inputLabel: {
                    sx: {
                    '&.Mui-focused': {
                        color: orange,
                    },
                    ...inputLabelProps?.sx,
                    },
                    ...inputLabelProps,
                },
                input: {
                    sx: {
                    '&.MuiOutlinedInput-root': {
                        '&.Mui-focused fieldset': {
                        borderColor: orange,
                        borderWidth: 1,
                        },
                    },
                    ...inputProps?.sx,
                    },
                    ...inputProps,
                },
                }}
            />

            <Button
                type="submit"
                aria-label={submitText}
                disableElevation
                disableRipple
                className={style.signUpButton}
                disabled={loading || !value.trim()}
            >
                {loading ? (
                <CircularProgress size={16} color="inherit" />
                ) : isSmallScreen ? (
                <SendRoundedIcon />
                ) : (
                <>
                    {submitText}
                    <SendRoundedIcon style={{ marginLeft: 6 }} />
                </>
                )}
            </Button>
        </form>
    );

    return (
        <div>
            {form}
            {status === "error" && (
                <div role="alert" style={{ fontSize: ".75rem", color: placement === "footer" ? "white" : undefined }}>
                    We couldn't verify your signup. Try again or{" "}
                    <a href="https://tomlooman.kit.com/" style={{ color: "inherit", textDecoration: "underline" }}>sign up on Kit</a>.
                </div>
            )}
        </div>
    );
};

export default SingleInputForm;