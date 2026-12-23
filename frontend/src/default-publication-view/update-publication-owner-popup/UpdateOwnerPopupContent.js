import * as Styled from '../update-organisation-popup/UpdateOrganisationPopupStyledComponents'
import React, {useState} from "react";
import SwalUpdateOwnerPopup from "sweetalert2";
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {faTimes} from "@fortawesome/free-solid-svg-icons";
import {useTranslation} from "react-i18next";
import {components} from "react-select";
import {Label, Required} from "../../components/field/FormField";
import AsyncSelect from "react-select/async";
import debounce from "debounce-promise";
import Constants from "../../sass/theme/_constants.scss";
import Api from "../../util/api/Api";
import {BlackButton, NextButton} from "../../styled-components/buttons/NavigationButtons";
import Toaster from "../../util/toaster/Toaster";
import ChevronDownBlackIcon from "../../resources/icons/ic-chevron-down-black.svg";
import "../../components/dropdown/dropdown.scss";
import StatusIcon from "../../components/statusicon/StatusIcon";
import {roleKeyToTranslationKey} from "../../util/MemberPositionOptionsHelper";
import {HelperFunctions} from "../../util/HelperFunctions";
import styled from "styled-components";

const Option = styled.div`
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
`;

const OptionTitleSection = styled.div`
    display: flex;
    flex-direction: column;
`;

const Title = styled.div`
    font-size: 1em;
    font-weight: 600;
`;

const Subtitle = styled.div`
    font-size: 0.85em;
    color: #555;
`;

function UpdateOwnerPopupContent(props) {
    const {t} = useTranslation();
    const [selectedOption, setSelectedOption] = useState(null);

    const DropdownIndicator = (indicatorProps) => (
        <components.DropdownIndicator {...indicatorProps}>
            <img src={ChevronDownBlackIcon} alt=""/>
        </components.DropdownIndicator>
    );

    const loadOptions = debounce((searchTerm) => fetchUsers(searchTerm), 400);

    function fetchUsers(searchTerm) {
        return new Promise((resolve) => {
            const config = {
                params: {
                    'filter[repoItem][EQ]': props.repoItemId,
                    'sort': 'name',
                    'fields[personSummaries]': 'name,position,rootInstitutesSummary,institutes,externInstitutes,hasLoggedIn'
                }
            };

            if (searchTerm) {
                config.params['filter[name][LIKE]'] = `%${searchTerm}%`;
            }

            const onFailure = (error) => {
                Toaster.showServerError(error);
                resolve([]);
            };

            Api.jsonApiGet('personSummaries', () => {}, (response) => {
                const data = response.data ?? [];
                const options = data.map(person => {
                    const labelNL = person.name || "Onbekende gebruiker";
                    const labelEN = person.name || "Unknown user";
                    const positionKey = roleKeyToTranslationKey[person.position];
                    const rootOrganisation = HelperFunctions.markExternInstitutes((person.rootInstitutesSummary ?? []).map(r => r.title), person.externInstitutes, t).join(', ');
                    const subOrganisations = (person.institutes ?? []).filter(institute => !rootOrganisation.includes(institute)).join(', ');
                    return {
                        value: person.id,
                        labelNL,
                        labelEN,
                        label: t('language.current_code') === 'nl' ? labelNL : labelEN,
                        position: positionKey ? t(positionKey) : person.position,
                        rootOrganisation,
                        subOrganisations,
                        hasLoggedIn: person.hasLoggedIn
                    };
                });
                resolve(options);
            }, onFailure, onFailure, config);
        });
    }

    const PersonOption = (optionProps) => {
        const {data} = optionProps;
        return (
            <components.Option {...optionProps}>
                <Option>
                    <OptionTitleSection>
                        <Title>{data.label}</Title>
                        {data.position && <Subtitle>{data.position}</Subtitle>}
                        {data.rootOrganisation && <Subtitle>{data.rootOrganisation}</Subtitle>}
                        {data.subOrganisations && <Subtitle style={{color: '#777'}}>{data.subOrganisations}</Subtitle>}
                    </OptionTitleSection>
                    <StatusIcon
                        color={data.hasLoggedIn ? 'green' : 'red'}
                        text={data.hasLoggedIn ? t('person.active') : t('person.inactive')}
                    />
                </Option>
            </components.Option>
        );
    };

    const selectStyles = {
        container: (base) => ({
            ...base,
            width: '100%'
        }),
        control: (base, state) => ({
            ...base,
            width: '100%',
            border: '1px solid ' + (state.isFocused ? Constants.majorelle : Constants.inputBorderColor) + ' !important',
            boxShadow: 'none'
        }),
        option: (base) => ({
            ...base,
            backgroundColor: undefined,
            color: undefined,
            ':active': {backgroundColor: undefined}
        })
    };

    return (
        <Styled.ContentRoot>
            <Styled.CloseButtonContainer onClick={() => SwalUpdateOwnerPopup.close()}>
                <FontAwesomeIcon icon={faTimes}/>
            </Styled.CloseButtonContainer>
            <Styled.Header>
                <Styled.Title>{t("publication.update_owner_popup.title")}</Styled.Title>
            </Styled.Header>
            <form>
                <div className="form-row flex-row form-field-container">
                    <div className="form-field">
                        <div className="form-row">
                            <div className="required-indicator">
                                <Required/>
                            </div>
                            <div className="form-column">
                                <Label text={t('publication.owner').toUpperCase()}/>
                                <AsyncSelect
                                    className="surf-dropdown searchable"
                                    classNamePrefix="surf-select"
                                    cacheOptions={false}
                                    defaultOptions={true}
                                    loadOptions={loadOptions}
                                    isSearchable={true}
                                    isClearable={true}
                                    value={selectedOption}
                                    placeholder={t('dropdown_field.placeholder')}
                                    styles={selectStyles}
                                    components={{DropdownIndicator, IndicatorSeparator: () => null, Option: PersonOption}}
                                    onChange={(selection) => setSelectedOption(selection)}
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </form>
            <div className={"flex-row justify-between"} style={{marginTop: 32}}>
                <BlackButton text={t("action.cancel")} onClick={() => props.onCancel()} />
                <NextButton
                    text={t("action.confirm")}
                    disabled={!selectedOption}
                    onClick={() => {
                        if (selectedOption.value === props.currentOwnerId) {
                            Toaster.showToaster({type: "info", message: t("toast.user_already_owner")});
                        } else {
                            props.onConfirm(selectedOption.value);
                        }
                    }}
                />
            </div>
        </Styled.ContentRoot>
    )
}

export default UpdateOwnerPopupContent;
