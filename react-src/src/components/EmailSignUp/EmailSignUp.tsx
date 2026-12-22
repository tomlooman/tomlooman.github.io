import React from "react";
import SingleInputForm from "../Forms/SigleInputForm";
import style from "./EmailSignUp.module.scss";

const EmailSignUp = () => {
    return (
        <div className={style.emailSignUpBanner}>
            <div className={style.emailSignUpContent}>
                <b>
                    Learn the Unreal Engine techniques used by AAA studios and experienced indie developers.<br/>Join 8000+ developers receiving my latest articles, optimization tips, and course updates.
                </b>

                <SingleInputForm placement="homepage" placeholder="Enter your email" />
            </div>
        </div>
    );
};


export default EmailSignUp;