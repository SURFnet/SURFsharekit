import React from "react";
import './iconbuttontext.scss'
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {useTranslation} from "react-i18next";
import {Tooltip} from "../../field/FormField";

function IconButtonText(props) {
    const isDisabled = props.disabled || (props.className && props.className.includes('disabled'));
    const tooltipText = props.tooltipText;
    const tooltipWidth = props.width ?? "100%";
    const {t} = useTranslation();

    const handleClick = (event) => {
        if (isDisabled) {
            return;
        }
        props.onClick?.(event);
    };

    const button =
        <div className={`surf-icon-button-text ${props.className ?? ""}`} onClick={handleClick} style={props.style} aria-disabled={isDisabled}>
            <div className="icon-button">
                { props.faIcon ?
                    <FontAwesomeIcon icon={props.faIcon}/>
                    :
                    <img src={props.icon} alt="icon"/>
                }
            </div>
            {
                props.buttonText && <span className={"button-text"}><h5>{props.buttonText}</h5></span>
            }
        </div>

    return (
        tooltipText ? <Tooltip element={button} text={tooltipText} position={"bottom"} width={tooltipWidth}/> : button
    );
}

export default IconButtonText;