import React from "react";
import './horizontaltablist.scss'

function HorizontalTabList(props) {

    return <div className="horizontal-tab-list">
        {
            props.tabsTitles.map((title, i) => {
                    const marginClassAddition = i === 0 ? '' : ' with-margin'
                    const activeClassAddition = i === props.selectedIndex ? 'active' : ''
                    const isDisabled = props.disabledIndexes?.includes(i)

                    return <div className={"horizontal-tab " + marginClassAddition + (isDisabled ? ' disabled' : '')} onClick={() => !isDisabled && props.onTabClick(i)} key={i}>
                        <div className={"tab-title " + activeClassAddition}>
                            {title}
                            {props.tabsCounts && <TabCount count={props.tabsCounts[i]}/>}
                        </div>
                        <div className={"tab-underline " + activeClassAddition} />
                    </div>
                }
            )
        }
    </div>
}

function TabCount(props) {
    if (props.count === 0 || props.count == null) return;

    const displayCount = props.count > 99 ? '99+' : props.count;

    return <span className="tab-count">{displayCount}</span>
}

export default HorizontalTabList