import "./PersonCard.scss"
import UserIcon from '../../resources/icons/ic-user.svg';
import styled from "styled-components";
import {useTranslation} from "react-i18next";
import {memo} from "react";
import {greyLighter} from "../../Mixins";

export const PersonListItem = memo(function PersonListItem({name, position, isLoggedInUser}) {
    const {t} = useTranslation();

    return (
        <div className={"person-card"}>
            <IconWrapper>
                <IconContainer src={UserIcon} alt={""}/>
            </IconWrapper>
            <div className={"person-card-text-container"}>
                <div className={"person-card-text-container-header"}>
                    <h5>{name}</h5>
                    {isLoggedInUser && <p>({t("person_card.you")})</p>}
                </div>
                <p>{position}</p>
            </div>
        </div>
    )
})

const IconWrapper = styled.div`
    width: 40px;
    height: 40px;
    display: flex;
    align-items: center;
    justify-content: center;
    background-color: ${greyLighter};
    border-radius: 50%;
`;

const IconContainer = styled.img`
    width: 18px;
    height: 18px;
    filter: invert(27%) sepia(96%) saturate(2788%) hue-rotate(249deg) brightness(91%) contrast(93%);
`;