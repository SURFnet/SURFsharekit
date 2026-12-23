import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {faSearch, faTimes} from "@fortawesome/free-solid-svg-icons";
import React, {useEffect, useRef, useState} from "react";
import {useTranslation} from "react-i18next";
import "./UpdateTaskPersonPopup.scss"
import {HelperFunctions} from "../../../util/HelperFunctions";
import {PersonListItem} from "../../../components/personcard/PersonListItem";
import ButtonText from "../../../components/buttons/buttontext/ButtonText";
import Toaster from "../../../util/toaster/Toaster";
import Api from "../../../util/api/Api";
import {roleKeyToTranslationKey} from "../../../util/MemberPositionOptionsHelper";
import {StorageKey, useAppStorageState} from "../../../util/AppStorage";
import LoadingIndicator from "../../../components/loadingindicator/LoadingIndicator";

const PEOPLE_PAGE_SIZE = 20;

export function UpdateTaskPersonPopupContent(props) {
    const {t} = useTranslation()
    const [user] = useAppStorageState(StorageKey.USER);
    const [personOptions, setPersonOptions] = useState([])
    const [selectedPerson, setSelectedPerson] = useState(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [isLoadingPeople, setIsLoadingPeople] = useState(false);
    const [hasMorePeople, setHasMorePeople] = useState(true);
    const cancelToken = useRef();
    const nextPage = useRef(1);
    const isLoadingPeopleRef = useRef(false);
    const debouncedQueryChange = HelperFunctions.debounce(setSearchQuery)

    // Keep the selected person in the list of options
    const addSelectedPersonToOptions = (options, person) => {
        // If no person is selected, return the original options
        if (!person) {
            return options;
        }

        // If the selected person is already in the options, return the original options
        const alreadyExists = options.some(option => option.id === person.id);
        if (alreadyExists) {
            return options;
        }

        // Return the original options with the selected person added to the beginning
        return [person, ...options];
    };

    useEffect(() => {
        setPersonOptions([]);
        setHasMorePeople(true);
        nextPage.current = 1;
        loadPeople(searchQuery, 1, true);

        return () => {
            isLoadingPeopleRef.current = false;
            cancelToken.current?.cancel("People request cancelled.");
        };
    }, [searchQuery, props.instituteId])

    function loadPeople(searchTerm, page, replaceOptions = false) {
        if (isLoadingPeopleRef.current) {
            return;
        }

        isLoadingPeopleRef.current = true;
        setIsLoadingPeople(true);

        fetchUsers(searchTerm, page).then(({options, totalCount}) => {
            setPersonOptions(currentOptions => {
                if (replaceOptions) {
                    return options;
                }

                const uniqueOptions = new Map(
                    [...currentOptions, ...options].map(option => [option.id, option])
                );
                return [...uniqueOptions.values()];
            });

            nextPage.current = page + 1;
            setHasMorePeople(page * PEOPLE_PAGE_SIZE < totalCount);
            isLoadingPeopleRef.current = false;
            setIsLoadingPeople(false);
        });
    }

    function fetchUsers(searchTerm, page) {
        return new Promise((resolve) => {
            const config = {
                params: {
                    'filter[canHandleTasksForInstituteUuid][EQ]': props.instituteId,
                    'page[number]': page,
                    'page[size]': PEOPLE_PAGE_SIZE,
                    'sort': 'name',
                }
            };

            if (searchTerm) {
                config.params['filter[name][LIKE]'] = `%${searchTerm}%`;
            }

            const onFailure = (error) => {
                Toaster.showServerError(error);
                resolve({options: [], totalCount: 0});
            };

            config.cancelToken = cancelToken.current;
            cancelToken.current = Api.jsonApiGet('personSummaries', () => {}, (response) => {
                const data = response.data ?? [];
                const options = data.map(person => {
                    const labelNL = person.name || "Onbekende gebruiker";
                    const labelEN = person.name || "Unknown user";
                    const positionTranslationKey = roleKeyToTranslationKey[person.position];
                    return {
                        id: person.id,
                        name: t('language.current_code') === 'nl' ? labelNL : labelEN,
                        position: t(positionTranslationKey)
                    };
                });
                resolve({
                    options,
                    totalCount: response.meta?.totalCount ?? options.length
                });
            }, onFailure, onFailure, config);
        });
    }

    function handlePeopleScroll(event) {
        const {scrollTop, clientHeight, scrollHeight} = event.currentTarget;
        const isNearBottom = scrollHeight - scrollTop - clientHeight < 80;

        if (isNearBottom && hasMorePeople && !isLoadingPeopleRef.current) {
            loadPeople(searchQuery, nextPage.current);
        }
    }

    const displayedPersonOptions = addSelectedPersonToOptions(personOptions, selectedPerson);

    let popupContent = ([
        <div className={"update-task-person"}>
            <div className={"update-task-person-header"}>
                <h2>{t("dashboard.tasks.update_task_user.title")}</h2>
                <p>{t("dashboard.tasks.update_task_user.description")}</p>
            </div>
            <div className={"update-task-person-content"}>
                <div className="update-task-person-search">
                    <div className="update-task-person-search-bar">
                        <FontAwesomeIcon icon={faSearch}/>
                        <input
                            type="text"
                            placeholder={t("dashboard.tasks.update_task_user.search_placeholder")}
                            defaultValue={searchQuery}
                            onChange={(e) => {
                                debouncedQueryChange(e.target.value)
                            }}
                        />
                    </div>
                </div>
                <fieldset
                    className={`update-task-person-list${isLoadingPeople && displayedPersonOptions.length === 0 ? " loading" : ""}`}
                    onScroll={handlePeopleScroll}
                >
                    {isLoadingPeople && displayedPersonOptions.length === 0 ? <LoadingIndicator/> : displayedPersonOptions.map((person) => {
                        const isLoggedInUser = person.id != null
                            && user?.id != null
                            && String(person.id) === String(user.id);

                        return (
                            <label
                                key={person.id}
                                className={`update-task-person-list-item${selectedPerson?.id === person.id ? " selected" : ""}`}
                                htmlFor={`person-${person.id}`}
                            >
                                <input
                                    id={`person-${person.id}`}
                                    type="radio"
                                    name="selected-person"
                                    value={person.id}
                                    checked={selectedPerson?.id === person.id}
                                    onChange={() => setSelectedPerson(person)}
                                />
                                <span
                                    className={"update-task-person-radio"}
                                    aria-hidden={true}
                                />
                                <PersonListItem
                                    {...person}
                                    isLoggedInUser={isLoggedInUser}
                                />
                            </label>
                        )
                    })}
                    {isLoadingPeople && displayedPersonOptions.length > 0 && <LoadingIndicator/>}
                </fieldset>

                <div className={"update-task-person-button-container"}>
                    <ButtonText
                        text={t("action.cancel")}
                        onClick={props.onCancel}
                    />
                    <ButtonText
                        disabled={!selectedPerson}
                        text={t("action.continue")}
                        buttonType={"callToAction"}
                        onClick={() => {
                            props.onConfirm(selectedPerson.id)
                        }}
                    />
                </div>
            </div>
        </div>
    ])

    return (
        <div className={"add-person-popup-content-wrapper"}>
            <div className={"add-person-popup-content"}>
                <div className={"close-button-container"}
                     onClick={props.onCancel}>
                    <FontAwesomeIcon icon={faTimes}/>
                </div>
                {popupContent}
            </div>
        </div>
    )
}

